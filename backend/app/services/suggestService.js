// backend/app/ai/suggestService.js
// Sugestão de receitas por ingredientes, 100% local (sem IA/embeddings)
// Resiliente: funciona mesmo que a tabela "recipes" NÃO tenha a coluna "ingredientes".

const { Pool } = require('pg');

let db;
try { db = require('../../config/db'); } catch {}
function isPg(x) { return x && typeof x.query === 'function'; }
if (!isPg(db)) {
  const {
    DATABASE_URL,
    DB_USER, DB_PASS, DB_HOST, DB_PORT, DB_NAME,
    PGUSER, PGPASSWORD, PGHOST, PGPORT, PGDATABASE
  } = process.env;
  const conn =
    DATABASE_URL ||
    `postgres://${encodeURIComponent(DB_USER || PGUSER || 'postgres')}:${encodeURIComponent(DB_PASS || PGPASSWORD || '')}` +
    `@${DB_HOST || PGHOST || '127.0.0.1'}:${DB_PORT || PGPORT || '5432'}/${DB_NAME || PGDATABASE || 'trabalho'}`;
  db = new Pool({ connectionString: conn });
}

function normalize(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Sinônimos/normalizações simples (ajuste à vontade)
function canonicalize(s = '') {
  return s
    .replace(/\bmu?ssarela\b/g, 'mussarela')
    .replace(/\bqueijo\s+parmes(ao|ão)\b/g, 'parmesao')
    .replace(/\bmacarrao\b/g, 'espaguete')
    .replace(/\bazeite\b/g, 'oleo') // opcional: unificar “azeite” e “óleo”
    ;
}

function toTokens(str = '') {
  const norm = canonicalize(normalize(str));
  return Array.from(new Set(norm.split(/[^a-z0-9]+/g).filter(Boolean)));
}

function tokensFromIngredientesField(text = '') {
  // aceita linhas, vírgulas, ponto-e-vírgula…
  return toTokens(text);
}

function scoreRecipe(userTokSet, recipeTok) {
  const recipeSet = new Set(recipeTok);
  let hits = 0;
  for (const t of userTokSet) if (recipeSet.has(t)) hits++;

  const covUser = hits / Math.max(1, userTokSet.size);
  const covRec  = hits / Math.max(1, recipeSet.size);
  const score   = hits + 0.5 * covUser + 0.25 * covRec;

  const missing = [];
  for (const t of recipeSet) if (!userTokSet.has(t)) missing.push(t);

  return { score, hits, missing };
}

async function tableHasColumn(table, col) {
  try {
    const q = `
      SELECT 1
        FROM information_schema.columns
       WHERE table_schema = COALESCE(current_schema(), 'public')
         AND table_name = $1
         AND column_name = $2
       LIMIT 1`;
    const r = await db.query(q, [table, col]);
    return !!r.rowCount;
  } catch {
    return false;
  }
}

async function fetchSiteCandidates({ roughFilter = [] }) {
  const hasIngredientes = await tableHasColumn('recipes', 'ingredientes');

  // SELECT seguro: se não existir, devolve '' como alias
  const selectSql = hasIngredientes
    ? `SELECT id, title, slug, COALESCE(tags,'') AS tags, COALESCE(ingredientes,'') AS ingredientes FROM recipes`
    : `SELECT id, title, slug, COALESCE(tags,'') AS tags, '' AS ingredientes FROM recipes`;

  let whereSql = '';
  let vals = [];
  if (hasIngredientes && roughFilter.length) {
    const likeClauses = roughFilter.slice(0, 6).map((_, i) => `ingredientes ILIKE $${i + 1}`).join(' OR ');
    vals = roughFilter.slice(0, 6).map(t => `%${t}%`);
    whereSql = ` WHERE ${likeClauses}`;
  }

  const sql = `${selectSql}${whereSql} LIMIT 1000`;
  const r = await db.query(sql, vals);
  return r.rows.map(row => ({ ...row, source: 'site' }));
}

async function fetchExternalCandidates({ roughFilter = [] }) {
  // external_recipes tem 'ingredientes' no seed; se a tabela não existir, só retorna []
  try {
    let whereSql = '';
    let vals = [];
    if (roughFilter.length) {
      const likeClauses = roughFilter.slice(0, 6).map((_, i) => `ingredientes ILIKE $${i + 1}`).join(' OR ');
      vals = roughFilter.slice(0, 6).map(t => `%${t}%`);
      whereSql = ` WHERE ${likeClauses}`;
    }
    const q = `
      SELECT id, title, slug, COALESCE(tags,'') AS tags, COALESCE(ingredientes,'') AS ingredientes
        FROM external_recipes
        ${whereSql}
        LIMIT 1000`;
    const r = await db.query(q, vals);
    return r.rows.map(row => ({ ...row, source: 'external' }));
  } catch {
    return [];
  }
}

async function fetchCandidates({ includeExternal = false, roughFilter = [] }) {
  const site = await fetchSiteCandidates({ roughFilter });
  if (!includeExternal) return site;
  const ext = await fetchExternalCandidates({ roughFilter });
  return site.concat(ext);
}

async function suggestByIngredients({ ingredients = '', message = '', includeExternal = false }) {
  const userTokens = toTokens(ingredients);
  const userTokSet = new Set(userTokens);

  if (userTokens.length === 0) {
    return {
      text: 'Liste alguns ingredientes (ex.: "ovos, leite, farinha") para eu sugerir receitas.',
      sources: null
    };
  }

  const candidates = await fetchCandidates({ includeExternal, roughFilter: userTokens });

  const scored = candidates
    .map(r => {
      const rTok = tokensFromIngredientesField(r.ingredientes || '');
      const { score, hits, missing } = scoreRecipe(userTokSet, rTok);
      const titleTok = toTokens(r.title);
      const titleHit = titleTok.some(t => userTokSet.has(t)) ? 0.2 : 0;
      return { r, score: score + titleHit, hits, missing };
    })
    .filter(x => x.hits > 0) // pelo menos 1 ingrediente em comum
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length === 0) {
    return {
      text: "Não encontrei receitas compatíveis com esses ingredientes. Tente listar itens mais genéricos (ex.: 'farinha, ovos, leite').",
      sources: null
    };
  }

  const linhas = [];
  for (const { r, hits, missing } of scored) {
    const faltam = missing.slice(0, 5).join(', ');
    const origem = r.source === 'external' ? ' (externa)' : '';
    linhas.push(`• **${r.title}**${origem}\n  - Combinou com ${hits} ingrediente(s).\n  - Pode faltar: ${faltam || '—'}.`);
  }

  const sources = scored.map(({ r }) => {
    const path = r.source === 'site' && r.slug ? `/receitas/${r.slug}` : '';
    return `- ${r.title}${r.source === 'external' ? ' [externa]' : ''}${path ? ` — ${path}` : ''}`;
  }).join('\n');

  const intro = message ? `Preferências: _${message}_\n\n` : '';
  const body  = `${intro}Com base nos ingredientes informados, você pode tentar:\n\n${linhas.join('\n\n')}`;

  // devolvemos as fontes SEPARADAS; o front adiciona no final (evita duplicação)
  return { text: body, sources };
}

module.exports = { suggestByIngredients };
