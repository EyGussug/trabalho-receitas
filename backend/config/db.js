// backend/config/db.js
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Pool } = require('pg');
const { databaseUrl } = require('./index');

function buildConfig() {
  // 1) DATABASE_URL (Quando existir)
  if (databaseUrl) {
    return {
      connectionString: databaseUrl,
      max: 10,
    };
  }

  // 2)DB_* do .env - se faltarem, cair para PG*
  const host = process.env.DB_HOST || process.env.PGHOST || 'localhost';
  const port = Number(process.env.DB_PORT || process.env.PGPORT || 5432);
  const user = process.env.DB_USER || process.env.PGUSER || 'postgres';
  const password = (process.env.DB_PASS ?? process.env.PGPASSWORD ?? '');
  const database = process.env.DB_NAME || process.env.PGDATABASE || 'trabalho';

  return { host, port, user, password, database, max: 10 };
}

const pool = new Pool(buildConfig());

module.exports = { pool };
