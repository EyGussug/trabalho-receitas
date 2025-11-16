// backend/app/modelos/Audit.js
const { pool } = require('../../config/db');

class Audit {
  static async log({ actorId, targetId, action, changes = null, ip = null, userAgent = null }, client = null) {
    const cli = client || pool;
    await cli.query(
      `INSERT INTO user_audit (actor_id, target_id, action, changes, ip, user_agent)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [actorId || null, targetId || null, action, changes ? JSON.stringify(changes) : null, ip, userAgent]
    );
  }

  static async list({ page = 1, pageSize = 20 } = {}) {
    const p = Math.max(1, parseInt(page, 10) || 1);
    const ps = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));
    const off = (p - 1) * ps;
    const listQ = await pool.query(
      `SELECT id, actor_id, target_id, action, changes, ip, user_agent, created_at
         FROM user_audit
        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2`,
      [ps, off]
    );
    const countQ = await pool.query('SELECT COUNT(*) FROM user_audit');
    const total = parseInt(countQ.rows[0].count, 10);
    return { data: listQ.rows, meta: { total, page: p, pageSize: ps, pages: Math.max(1, Math.ceil(total / ps)) } };
  }
}

module.exports = Audit;
