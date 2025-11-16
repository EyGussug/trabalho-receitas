// backend/scripts/import_external_recipes.js
// Importa receitas externas a partir de um .md simples (ver modelo no README)
// Uso: node backend/scripts/import_external_recipes.js ./external_recipes.md

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { Pool } = require('pg');

const DB_URL = process.env.DATABASE_URL || `postgres://${process.env.DB_USER||'postgres'}:${process.env.DB_PASS||''}@${process.env.DB_HOST||'127.0.0.1'}:${process.env.DB_PORT||'5432'}/${process.env.DB_NAME||'trabalho'}`;
const pool = new Pool({ connectionString: DB_URL });

function normalize(s='') {
  return s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g,' ').trim();
}
function slugify(s='') {
  return normalize(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}

function parseMd(content) {
  // separa por linhas com --- (em linha sozinha)
  const blocks = content.split(/\n-{3,}\s*\n/g);
  const items = [];
  for (const raw of blocks) {
    const lines = raw.split(/\r?\n/);
    let title = '';
    let tags = '';
    let ingredientes = [];
    let inIngr = false;

    for (let i=0;i<lines.length;i++){
      const line = lines[i].trim();
      if (!line) continue;

      if (!title) {
        const m = line.match(/^#\s+(.+)/);
        if (m) { title = m[1].trim(); continue; }
      }
      if (line.toLowerCase().startsWith('tags:')) {
        tags = lines[i].slice(lines[i].indexOf(':')+1).trim();
        continue;
      }
      if (/^ingredientes:\s*$/i.test(line)) {
        inIngr = true;
        continue;
      }
      if (inIngr) {
        const m = line.match(/^[-•]\s*(.+)/);
        if (m) { ingredientes.push(m[1].trim()); continue; }
        // fim do bloco ingredientes quando linha não casa com "- ..."
        inIngr = false;
      }
    }

    if (title) {
      items.push({
        title: title.trim(),
        tags: tags || '',
        ingredientes: ingredientes.join('; ')
      });
    }
  }
  return items;
}

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS external_recipes (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      slug  TEXT,
      tags  TEXT,
      ingredientes TEXT
    )
  `);
}

async function upsertRecipe(r){
  const slug = slugify(r.title);
  // tenta update por slug; se não existir, tenta por título; se nada, insere
  const up1 = await pool.query(
    `UPDATE external_recipes
        SET title=$1, tags=$2, ingredientes=$3
      WHERE slug=$4
      RETURNING id`,
    [r.title, r.tags || '', r.ingredientes || '', slug]
  );
  if (up1.rowCount) return up1.rows[0].id;

  const up2 = await pool.query(
    `UPDATE external_recipes
        SET slug=$2, tags=$3, ingredientes=$4
      WHERE LOWER(title)=LOWER($1)
      RETURNING id`,
    [r.title, slug, r.tags || '', r.ingredientes || '']
  );
  if (up2.rowCount) return up2.rows[0].id;

  const ins = await pool.query(
    `INSERT INTO external_recipes (title, slug, tags, ingredientes)
     VALUES ($1,$2,$3,$4)
     RETURNING id`,
    [r.title, slug, r.tags || '', r.ingredientes || '']
  );
  return ins.rows[0].id;
}

async function main(){
  const file = process.argv[2] || path.join(process.cwd(), 'external_recipes.md');
  if (!fs.existsSync(file)) {
    console.error('Arquivo não encontrado:', file);
    process.exit(1);
  }
  const content = fs.readFileSync(file, 'utf8');
  const items = parseMd(content);
  if (!items.length) {
    console.error('Nada para importar. Verifique o formato do arquivo.');
    process.exit(2);
  }

  await ensureTable();

  let ok=0;
  for (const r of items) {
    const id = await upsertRecipe(r);
    ok++;
    console.log(`✓ ${r.title} (id=${id})`);
  }
  console.log(`\nImportadas/atualizadas ${ok} receita(s).`);
}

main().catch(err => {
  console.error(err);
  process.exit(3);
});
