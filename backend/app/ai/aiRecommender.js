// backend/app/ai/aiRecommender.js
// Carrega índice JSON e responde top-K por cosine similarity

const fs = require('fs');
const path = require('path');
const { embed } = require('./embedClient');

const IDX_PATH = path.join(__dirname, '..', '..', 'var', 'ai', 'recipe_index.json');

let index = null;
function loadIndex() {
  if (index) return index;
  if (!fs.existsSync(IDX_PATH)) return null;
  try {
    index = JSON.parse(fs.readFileSync(IDX_PATH, 'utf8'));
    return index;
  } catch { return null; }
}

function dot(a,b){ let s=0; for (let i=0;i<a.length;i++) s += a[i]*b[i]; return s; }
function norm(a){ return Math.sqrt(dot(a,a)); }
function cosine(a,b){ const na=norm(a), nb=norm(b); if (!na||!nb) return 0; return dot(a,b)/(na*nb); }

function toText(ingredients='', message=''){
  const ing = (ingredients||'').trim();
  const pref = (message||'').trim();
  return pref ? `${ing}\n${pref}` : ing;
}

function recommenderAvailable(){ return !!loadIndex(); }

async function suggestByEmbedding({ ingredients='', message='', includeExternal=false, k=3 }) {
  const idx = loadIndex();
  if (!idx) return null;

  const qemb = await embed(toText(ingredients, message));
  const scored = [];

  for (const it of idx.items) {
    if (!includeExternal && it.source === 'external') continue;
    const s = cosine(qemb, it.embedding);
    scored.push([s, it]);
  }

  scored.sort((a,b) => b[0] - a[0]);
  const top = scored.slice(0, k);

  if (!top.length) {
    return { text: "Não encontrei sugestões via IA para esses ingredientes.", sources: null };
  }

  const linhas = top.map(([score, it]) => {
    const pct = Math.round(score * 100);
    const origem = it.source === 'external' ? ' (externa)' : '';
    return `• **${it.title}**${origem} — similaridade ~${pct}%`;
  });

  const sources = top.map(([_, it]) => {
    if (it.source === 'site' && it.slug) return `- ${it.title} — /receitas/${it.slug}`;
    return `- ${it.title}${it.source==='external'?' [externa]':''}`;
  }).join('\n');

  const intro = message ? `Preferências: _${message}_\n\n` : '';
  const text  = `${intro}Sugestões (IA):\n\n${linhas.join('\n')}`;

  return { text, sources };
}

module.exports = { recommenderAvailable, suggestByEmbedding };
