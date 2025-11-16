// backend/app/controles/UserController.js
const bcrypt = require('bcryptjs');
const { pool } = require('../../config/db');

// GET /api/users?q=...
exports.list = async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const params = [];
    let where = '';

    if (q) {
      params.push(`%${q}%`, `%${q}%`);
      where = 'WHERE name ILIKE $1 OR email ILIKE $2';
    }

    const sql = `
      SELECT id, name, email, role, created_at
      FROM users
      ${where}
      ORDER BY created_at DESC
    `;
    const result = await pool.query(sql, params);
    const items = result.rows;

    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
};

// GET /api/users/:id
exports.get = async (req, res, next) => {
  try {
    const { id } = req.params;
    const r = await pool.query(
      'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id=$1',
      [id]
    );
    if (!r.rowCount) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }
    res.json(r.rows[0]);
  } catch (err) {
    next(err);
  }
};

// POST /api/users
exports.create = async (req, res, next) => {
  try {
    const { name, email, password, role = 'user' } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Campos obrigatórios ausentes.' });
    }

    const dup = await pool.query('SELECT 1 FROM users WHERE email=$1 LIMIT 1', [email]);
    if (dup.rowCount) {
      return res.status(409).json({ message: 'E-mail já cadastrado.' });
    }

    const hash = await bcrypt.hash(password, 12);
    const ins = await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, NOW(), NOW())
       RETURNING id, name, email, role, created_at`,
      [name, email, hash, role]
    );

    res.status(201).json(ins.rows[0]);
  } catch (err) {
    next(err);
  }
};

// PUT /api/users/:id
exports.update = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { name, email, password, role } = req.body || {};

    if (email) {
      const c = await pool.query(
        'SELECT 1 FROM users WHERE email=$1 AND id<>$2 LIMIT 1',
        [email, id]
      );
      if (c.rowCount) {
        return res.status(409).json({ message: 'E-mail já cadastrado.' });
      }
    }

    const sets = [];
    const vals = [];
    let i = 1;

    if (name)  { sets.push(`name=$${i++}`);  vals.push(name); }
    if (email) { sets.push(`email=$${i++}`); vals.push(email); }
    if (role)  { sets.push(`role=$${i++}`);  vals.push(role); }

    if (password) {
      const hash = await bcrypt.hash(password, 12);
      sets.push(`password_hash=$${i++}`); vals.push(hash);
    }

    if (!sets.length) {
      return res.status(400).json({ message: 'Nada para atualizar.' });
    }

    sets.push('updated_at=NOW()');

    const q = `
      UPDATE users
         SET ${sets.join(', ')}
       WHERE id=$${i}
       RETURNING id, name, email, role, updated_at
    `;
    vals.push(id);

    const up = await pool.query(q, vals);
    if (!up.rowCount) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    res.json(up.rows[0]);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/users/:id
exports.remove = async (req, res, next) => {
  try {
    const id = req.params.id;

    // não permite excluir a si mesmo
    if (req.session?.user?.id === id) {
      return res.status(403).json({ message: 'Você não pode excluir sua própria conta.' });
    }

    const r = await pool.query('SELECT role FROM users WHERE id=$1', [id]);
    if (!r.rowCount) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    // não permite remover o último admin
    if (r.rows[0].role === 'admin') {
      const cnt = await pool.query(
        "SELECT COUNT(*)::int AS n FROM users WHERE role='admin' AND id<>$1",
        [id]
      );
      if (cnt.rows[0].n === 0) {
        return res.status(409).json({ message: 'Não é permitido remover o último administrador.' });
      }
    }

    await pool.query('DELETE FROM users WHERE id=$1', [id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};
