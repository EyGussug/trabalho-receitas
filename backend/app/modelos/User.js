// backend/app/modelos/User.js
const { pool } = require('../../config/db');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

function fromRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPublic(user) {
  if (!user) return null;
  const { passwordHash, ...pub } = user;
  return pub;
}

class User {
  static async findByEmail(email) {
    const { rows } = await pool.query(
      'SELECT * FROM users WHERE email=$1 LIMIT 1',
      [email]
    );
    return fromRow(rows[0]);
  }

static async create({ id, name, email, passwordHash, role = 'user' }) {
  const uid = id || uuidv4();
  const { rows } = await pool.query(
    `INSERT INTO users (id, name, email, password_hash, role, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5, NOW(), NOW())
     RETURNING *`,
    [uid, name, email, passwordHash, role]
  );
  return fromRow(rows[0]);
}


  static async ensureSeedAdmin() {
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@gussug.local';
    const adminPass  = process.env.SEED_ADMIN_PASS  || '123456';
    const exists = await this.findByEmail(adminEmail);
    if (exists) return exists;
    const passwordHash = await bcrypt.hash(adminPass, 12);
    return await this.create({ name: 'Admin', email: adminEmail, passwordHash, role: 'admin' });
  }

  static toPublic(u) { return toPublic(u); }
}

module.exports = User;
