// backend/scripts/build_recipe_embedding_index.js
// Gera um índice JSON com embeddings das receitas (site + externas)

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Pool } = require('pg');
const { embed } = require('../app/ai/embedClient');

const DB_URL =
  process.env.DATABASE_URL ||
  `postgres://${process.env.DB_USER||'postgres'}:${process.env.DB_PASS||''}` +
  `@${process.env.DB_HOST||'127.0.0.1'}:${process.env.DB_PORT||'5432'}/${process.env.DB_NAME||'trabalho'}`;

const pool = new Pool({ connectionString: DB_URL });
const OUT_DIR = path.join(__dirname, '..', '..', 'var', 'ai');
const OUT_FILE = path.join(OUT_DIR, 'recipe_index.json');

function normalize(s=''){
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
}

async function fetchRecipes() {
  const items = [];
  // recipes (site)
  try {
    const q = await pool.query(`
      SELECT id, title, COALESCE(slug,'') AS slug, COALESCE(tags,'') AS tags, COALESCE(ingredientes,'') AS ingredientes
      FROM recipes
    `);
    for (const r of q.rows) {
      items.push({
        id: `site:${r.id}`,
        source: 'site',
        title: r.title,
        slug: r.slug || null,
        url: r.slug ? `/receitas/${r.slug}` : null,
        text: `${r.title}\n${r.tags}\n${r.ingredientes}`
      });
    }
  } catch { /* tabela pode existir sem 'ingredientes'; mesmo assim concatenamos título/tags */ 
    const q = await pool.query(`SELECT id, title, COALESCE(slug,'') AS slug, COALESCE(tags,'') AS tags FROM recipes`);
    for (const r of q.rows) {
      items.push({
        id: `site:${r.id}`,
        source: 'site',
        title: r.title,
        slug: r.slug || null,
        url: r.slug ? `/receitas/${r.slug}` : null,
        text: `${r.title}\n${r.tags}`
      });
    }
  }

  // external_recipes (externas)
  try {
    const q = await pool.query(`
      SELECT id, title, COALESCE(slug,'') AS slug, COALESCE(tags,'') AS tags, COALESCE(ingredientes,'') AS ingredientes
      FROM external_recipes
    `);
    for (const r of q.rows) {
      items.push({
        id: `external:${r.id}`,
        source: 'external',
        title: r.title,
        slug: r.slug || null,
        url: null,
        text: `${r.title}\n${r.tags}\n${r.ingredientes}`
      });
    }
  } catch { /* tabela externa pode não existir */ }

  return items;
}

async function main() {
  const rows = await fetchRecipes();
  if (!rows.length) throw new Error('Nenhuma receita encontrada para indexar.');

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const out = [];
  let dim = null, n = 0;
  for (const r of rows) {
    const txt = normalize(r.text);
    const emb = await embed(txt);
    if (!dim) dim = emb.length;
    out.push({
      id: r.id,
      source: r.source,
      title: r.title,
      slug: r.slug,
      url: r.url,
      embedding: emb
    });
    n++;
    if (n % 10 === 0) console.log(`.. indexados ${n}/${rows.length}`);
  }

  fs.writeFileSync(OUT_FILE, JSON.stringify({ dim, items: out }, null, 0));
  console.log(`\n✓ Índice IA salvo em ${OUT_FILE} (itens=${out.length}, dim=${dim})`);
}

main().catch(e => {
  console.error('[build_index] erro:', e.message);
  process.exit(1);
});
