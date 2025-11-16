// backend/app/rotas/ai.routes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const { spawn } = require('child_process');

const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');

// Dependências do chat — carregamento tolerante (RAG)
let answerOnce;
try {
  ({ answerOnce } = require('../ai/ragPipeline'));
} catch (_) {
  console.warn('[ai] ragPipeline não carregado; RAG ficará indisponível');
}

// ===================== CHAT =====================
// POST /api/ai/chat
router.post('/chat', async (req, res) => {
  try {
    const body = req.body || {};

    // "mode": "support" (perguntas) ou "suggest" (sugestões)
    const mode = String(body.mode || 'support').trim();

    // mensagem pode vir como "message" (front novo) ou "question" (algum legado)
    const rawMessage = body.message ?? body.question ?? '';
    const question = String(rawMessage).trim();

    const ingredients = String(body.ingredients || '').trim();
    const includeExternal = !!body.includeExternal;

    if (!question) {
      return res.status(400).json({ error: true, message: 'Mensagem vazia' });
    }

    if (!answerOnce) {
      return res
        .status(501)
        .json({ error: true, message: 'RAG não configurado' });
    }

    // ----------------- MODO SUGESTÕES -----------------
    if (mode === 'suggest') {
      // Usamos o MESMO motor do RAG (answerOnce),
      // só enriquecendo a pergunta com contexto de sugestão.
      const extras = [];

      if (ingredients) {
        extras.push(
          `O usuário informou estes ingredientes disponíveis: ${ingredients}. ` +
          `Priorize receitas que usem esses ingredientes.`
        );
      }

      if (includeExternal === false) {
        extras.push(
          'Prefira sugerir apenas receitas internas do site, evitando receitas externas.'
        );
      } else if (includeExternal === true) {
        extras.push(
          'Você pode sugerir receitas internas do site e também receitas externas, ' +
          'se forem adequadas ao pedido.'
        );
      }

      const fullQuestion = extras.length
        ? `${question}\n\n${extras.join('\n')}`
        : question;

      const { answer, sources } = await answerOnce({
        question: fullQuestion,
        lang: 'pt-BR'
      });

      return res.json({
        answer,
        sources: sources || []
      });
    }

    // ----------------- MODO PERGUNTAS (padrão) -----------------
    const { answer, sources } = await answerOnce({
      question,
      lang: 'pt-BR'
    });

    return res.json({
      answer,
      sources: sources || []
    });
  } catch (err) {
    console.error('[ai/chat]', err);
    return res
      .status(500)
      .json({ error: true, message: 'Falha no chat' });
  }
});

// ===================== INSIGHTS (admin) =====================
// OBS: o server.js já monta este router em /api/ai
router.post(
  '/insights/recompute',
  requireAuth,
  requireRole('admin'),
  (req, res) => {
    try {
      const script = path.join(
        __dirname,
        '../../scripts/recompute_insights.js'
      );
      const proc = spawn(process.execPath, [script], {
        stdio: ['ignore', 'pipe', 'pipe']
      });

      let out = '',
        err = '';
      proc.stdout.on('data', d => (out += d.toString()));
      proc.stderr.on('data', d => (err += d.toString()));
      proc.on('close', code => {
        if (code === 0)
          return res.json({ ok: true, out: out.trim() });

        console.error('[insights:recompute]', { code, err, out });
        res.status(500).json({
          error: true,
          message: 'recompute failed',
          code,
          err
        });
      });
    } catch (e) {
      console.error('[insights:recompute] throw', e);
      res
        .status(500)
        .json({ error: true, message: 'recompute threw' });
    }
  }
);

module.exports = router;
