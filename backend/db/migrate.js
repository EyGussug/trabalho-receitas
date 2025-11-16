const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS migrations(
      name TEXT PRIMARY KEY,
      run_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function appliedSet() {
  const { rows } = await pool.query('SELECT name FROM migrations');
  return new Set(rows.map(r => r.name));
}

async function run() {
  await ensureMigrationsTable();
  const applied = await appliedSet();
  const dir = path.resolve(__dirname, 'migrations');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
  for (const f of files) {
    if (applied.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), 'utf-8');
    console.log('> applying', f);
    await pool.query('BEGIN');
    try {
      await pool.query(sql);
      await pool.query('INSERT INTO migrations(name) VALUES($1)', [f]);
      await pool.query('COMMIT');
      console.log('  ok');
    } catch (e) {
      await pool.query('ROLLBACK');
      console.error('  fail:', e.message);
      throw e;
    }
  }
}

if (require.main === module) {
  run().then(()=>{
    console.log('Migrations ok');
    process.exit(0);
  }).catch(err=>{
    console.error(err);
    process.exit(1);
  });
}

module.exports = { runMigrations: run };
