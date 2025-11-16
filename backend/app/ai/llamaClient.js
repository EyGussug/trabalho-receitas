// backend/app/ai/llamaClient.js
// Cliente para servidores OpenAI-compat do llama.cpp (chat + embeddings)
// Requer Node 18+ (fetch nativo)

const BASE_CHAT  = process.env.AI_CHAT_BASE_URL  || 'http://127.0.0.1:8081';
const BASE_EMBED = process.env.AI_EMBED_BASE_URL || ''; // se vazio, cai no BASE_CHAT como fallback

const CHAT_MODEL  = process.env.AI_CHAT_MODEL  || './models/mistral-7b-instruct-v0.2.Q4_K_M.gguf';
const EMBED_MODEL = process.env.AI_EMBED_MODEL || './models/nomic-embed-text-v1.5.Q5_K_M.gguf';

const AI_CTX_SIZE    = Number(process.env.AI_CTX_SIZE    || 4096);
const AI_MAX_TOKENS  = Number(process.env.AI_MAX_TOKENS  || 512);
const AI_TEMPERATURE = Number(process.env.AI_TEMPERATURE || 0.2);
const AI_TOP_K       = Number(process.env.AI_TOP_K       || 40);
const AI_TOP_P       = Number(process.env.AI_TOP_P       || 0.95);

// Robustez de rede
const AI_HTTP_TIMEOUT_MS     = Number(process.env.AI_HTTP_TIMEOUT_MS     || 60000); 
const AI_EMBED_RETRIES       = Number(process.env.AI_EMBED_RETRIES       || 2);
const AI_EMBED_COOLDOWN_MS   = Number(process.env.AI_EMBED_COOLDOWN_MS   || 150);
const AI_CHAT_SSE_TIMEOUT_MS = Number(process.env.AI_CHAT_SSE_TIMEOUT_MS || 60000);

function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

function ensureOkRes(res, bodyText){
  if (!res.ok) {
    const snip = bodyText ? ` – ${String(bodyText).slice(0,200)}` : '';
    throw new Error(`AI server error: ${res.status} ${res.statusText}${snip}`);
  }
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = AI_HTTP_TIMEOUT_MS) {
  const ac = new AbortController();
  const t  = setTimeout(() => ac.abort(new Error('timeout')), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ac.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Chat (resposta inteira) */
async function chat(messages, opts = {}) {
  const body = {
    model: 'local-model',
    messages,
    temperature: opts.temperature ?? AI_TEMPERATURE,
    max_tokens:  opts.max_tokens  ?? AI_MAX_TOKENS,
    top_k:       opts.top_k       ?? AI_TOP_K,
    top_p:       opts.top_p       ?? AI_TOP_P,
    stream: false,
  };

  const res = await fetchWithTimeout(`${BASE_CHAT}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type':'application/json', 'Connection':'close' },
    body: JSON.stringify(body),
  });

  const txt = await res.text();
  ensureOkRes(res, txt);

  const json = safeJson(txt);
  return json?.choices?.[0]?.message?.content ?? '';
}

/** Chat streaming (retorna AsyncGenerator de chunks de texto) */
async function* chatStream(messages, opts = {}) {
  const body = {
    model: 'local-model',
    messages,
    temperature: opts.temperature ?? AI_TEMPERATURE,
    max_tokens:  opts.max_tokens  ?? AI_MAX_TOKENS,
    top_k:       opts.top_k       ?? AI_TOP_K,
    top_p:       opts.top_p       ?? AI_TOP_P,
    stream: true,
  };

  // ⚠️ Correção: uma única requisição, lendo o SSE direto dela
  const res = await fetchWithTimeout(`${BASE_CHAT}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'text/event-stream',
      'Connection': 'close',
    },
    body: JSON.stringify(body),
  }, AI_CHAT_SSE_TIMEOUT_MS);

  if (!res.ok) {
    // evita consumir o corpo do stream (pode ser longo)
    throw new Error(`AI server error: ${res.status} ${res.statusText}`);
  }

  const reader  = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // processa linhas SSE "data: {json}"
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith('data:')) continue;
      const data = t.slice(5).trim();
      if (!data || data === '[DONE]') continue;

      try {
        const obj = JSON.parse(data);
        const delta = obj.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // ignora fragmentos incompletos
      }
    }
  }
}

/** Embeddings: retorna array de vetores (com retries e conexão curta) */
async function embed(texts) {
  const base   = BASE_EMBED || BASE_CHAT;
  const inputs = Array.isArray(texts) ? texts : [texts];

  let attempt = 0;
  while (true) {
    try {
      const res = await fetchWithTimeout(`${base}/v1/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type':'application/json', 'Connection':'close' },
        body: JSON.stringify({ model: 'local-embed', input: inputs }),
      });

      const txt = await res.text();
      ensureOkRes(res, txt);

      const json = safeJson(txt);
      const out = (json?.data || []).map(d => d.embedding);
      if (!Array.isArray(out) || out.length !== inputs.length) {
        throw new Error(`embedding length mismatch: got ${out.length}, expected ${inputs.length}`);
      }
      if (AI_EMBED_COOLDOWN_MS > 0) await sleep(AI_EMBED_COOLDOWN_MS);
      return out;
    } catch (err) {
      attempt++;
      if (attempt > (AI_EMBED_RETRIES + 1)) throw err;
      await sleep(300 * attempt);
    }
  }
}

function safeJson(txt){ try { return JSON.parse(txt); } catch { return null; } }

module.exports = {
  chat,
  chatStream,
  embed,
  config: {
    BASE_CHAT, BASE_EMBED, CHAT_MODEL, EMBED_MODEL,
    AI_CTX_SIZE, AI_MAX_TOKENS, AI_TEMPERATURE, AI_TOP_K, AI_TOP_P,
    AI_HTTP_TIMEOUT_MS, AI_EMBED_RETRIES, AI_EMBED_COOLDOWN_MS, AI_CHAT_SSE_TIMEOUT_MS
  }
};
