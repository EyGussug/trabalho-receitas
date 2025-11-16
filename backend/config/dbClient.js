// backend/config/dbClient.js
// Adapter que garante uma função query(text, params)
const db = require('./db'); // seu módulo atual (não mude)

function pickQuery(adapter) {
  if (adapter && typeof adapter.query === 'function') return adapter.query.bind(adapter);
  if (adapter && adapter.pool && typeof adapter.pool.query === 'function') return adapter.pool.query.bind(adapter.pool);
  throw new Error('config/db deve exportar { query } ou { pool.query }');
}

module.exports = {
  query: pickQuery(db),
};
