// backend/app/ai/embedClient.js
// Cliente resiliente: tenta OpenAI-compat (/v1/embeddings) e fallback /embed.

const BASE = process.env.AI_EMBED_BASE_URL || 'http://127.0.0.1:8082';
const MODEL = process.env.AI_EMBED_MODEL || 'text-embedding-3-small';

async function tryOpenAICompat(text) {
  const r = await fetch(`${BASE.replace(/\/+$/,'')}/v1/embeddings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: text, model: MODEL })
  });
  if (!r.ok) throw new Error(`openai-compat failed: ${r.status}`);
  const j = await r.json();
  if (!j.data?.[0]?.embedding) throw new Error('no embedding in response');
  return j.data[0].embedding.map(Number);
}

async function tryLlamaEmbed(text) {
  const r = await fetch(`${BASE.replace(/\/+$/,'')}/embed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: text, text })
  });
  if (!r.ok) throw new Error(`llama /embed failed: ${r.status}`);
  const j = await r.json();
  const emb = j.embedding || j.data?.[0]?.embedding;
  if (!emb) throw new Error('no embedding in /embed response');
  return emb.map(Number);
}

async function embed(text) {
  const s = String(text || '').slice(0, 4000);
  try { return await tryOpenAICompat(s); } catch {}
  return await tryLlamaEmbed(s);
}

module.exports = { embed };
