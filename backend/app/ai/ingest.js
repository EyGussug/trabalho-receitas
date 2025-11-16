// backend/app/ai/ingest.js
// Uso: node app/ai/ingest.js --dir=./public/receitas --source=site
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { embed } = require('./llamaClient');
const store = require('./vectorStore');

const args = Object.fromEntries(process.argv.slice(2).map(s => s.split('=').map(x => x.replace(/^--/, ''))));
const ROOT = path.join(__dirname, '../../');
const dir = args.dir ? path.resolve(ROOT, args.dir) : path.resolve(ROOT, './public/receitas');
const source = args.source || 'site';

(async () => {
  console.log(`[ingest] lendo HTMLs de: ${dir}`);
  const files = (await fs.promises.readdir(dir)).filter(f => f.endsWith('.html') || f.endsWith('.htm'));
  if (files.length === 0) {
    console.warn('[ingest] nenhum .html encontrado.');
    process.exit(0);
  }

  for (const fname of files) {
    const fpath = path.join(dir, fname);
    const raw = await fs.promises.readFile(fpath, 'utf8');
    const title = getTitle(raw) || fname;
    const text = htmlToText(raw);
    const chunks = chunkText(text, 1200, 200); // ~1200 chars com 200 de overlap

    console.log(`[ingest] ${fname}: ${chunks.length} chunks → embed...`);
    // === Embeddings com batch e retry ===
    const BATCH = Number(process.env.AI_INGEST_BATCH || 8);

    async function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

    async function safeEmbed(slice, tries = 2) {
        for (let t = 0; t <= tries; t++) {
            try {
                return await embed(slice);
              } catch (e) {
                console.warn(`[ingest] embed falhou (tentativa ${t+1}/${tries+1}, batch=${slice.length}):`, e?.code || e?.message || e);
                if (t < tries) await sleep(700);
              }
        }
  // fallback: se ainda falhar, faz 1 por 1 para não perder o arquivo
  const out = [];
  for (const s of slice) {
    out.push(...await safeEmbed([s], 1));
    await sleep(100);
  }
  return out;
}

const embeddings = [];
for (let i = 0; i < chunks.length; i += BATCH) {
  const slice = chunks.slice(i, i + BATCH);
  const embs = await safeEmbed(slice);
  if (embs.length !== slice.length) {
    throw new Error(`[ingest] tamanho inesperado: embs=${embs.length}, slice=${slice.length}`);
  }
  embeddings.push(...embs);
}


    const payload = {
      source,
      path: path.relative(ROOT, fpath).replaceAll('\\', '/'),
      url: null,
      title,
      meta: {},
      chunks: chunks.map((content, i) => ({
        index: i,
        content,
        embedding: embeddings[i]
      }))
    };

    await store.upsertDocumentWithChunks(payload);
    console.log(`[ingest] OK: ${fname}`);
  }

  console.log('[ingest] finalizado.');
})().catch(e => {
  console.error('[ingest] erro:', e);
  process.exit(1);
});

function getTitle(html) {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (m) return decodeEntities(m[1].trim());
  const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return h1 ? decodeEntities(stripTags(h1[1]).trim()) : null;
}

function htmlToText(html) {
  // remove scripts/styles
  html = html.replace(/<script[\s\S]*?<\/script>/gi, ' ')
             .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  // troca <br> por quebras
  html = html.replace(/<br\s*\/?>/gi, '\n');
  const txt = decodeEntities(stripTags(html))
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
  return txt;
}

function stripTags(s) { return s.replace(/<[^>]+>/g, ' '); }

function decodeEntities(s) {
  const map = { amp:'&', lt:'<', gt:'>', quot:'"', apos:"'" };
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(parseInt(d,10)))
    .replace(/&([a-z]+);/gi, (_, n) => map[n] || _);
}

function chunkText(s, size = 1200, overlap = 200) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const end = Math.min(i + size, s.length);
    out.push(s.slice(i, end));
    if (end === s.length) break;
    i = end - overlap;
    if (i < 0) i = 0;
  }
  return out;
}
