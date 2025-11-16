// backend/app/controles/aiController.js
require('dotenv').config();
const { retrieve, answerStream } = require('../ai/ragPipeline');
const { embed } = require('../ai/llamaClient');
const store = require('../ai/vectorStore');

function json(res, status, data){ res.status(status).json(data); }

// POST /api/ai/search  { query, k? }
async function searchHandler(req, res) {
  try {
    const { query, k = 5 } = req.body || {};
    if (!query || typeof query !== 'string') {
      return json(res, 400, { error: 'query obrigatório' });
    }
    const [qv] = await embed([query]);
    const rows = await store.similaritySearch({ queryEmbedding: qv, k: Number(k) });
    return json(res, 200, { query, k: Number(k), results: rows });
  } catch (e) {
    console.error('[ai:search] erro:', e);
    return json(res, 500, { error: String(e.message || e) });
  }
}

// POST /api/ai/chat  { question, k? }  -> SSE
async function chatHandler(req, res) {
  try {
    const { question, k = 5 } = req.body || {};
    if (!question || typeof question !== 'string') {
      res.status(400).json({ error: 'question obrigatório' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    const send = (obj) => {
      res.write(`data: ${JSON.stringify(obj)}\n\n`);
    };

    for await (const ev of answerStream({ question, k: Number(k) })) {
      if (ev.type === 'meta') {
        // envia contextos (para UI mostrar "Fontes")
        send({ type: 'meta', contexts: ev.contexts });
      } else if (ev.type === 'chunk') {
        send({ type: 'chunk', text: ev.text });
      } else if (ev.type === 'done') {
        send({ type: 'done' });
      }
    }
    res.end();
  } catch (e) {
    console.error('[ai:chat] erro:', e);
    try { res.write(`data: ${JSON.stringify({ type:'error', error:String(e.message||e) })}\n\n`); } catch {}
    res.end();
  }
}

module.exports = { searchHandler, chatHandler };
