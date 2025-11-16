const express = require('express');
const router = express.Router();

const { listInsights, getInsight } = require('../controles/aiInsights.controller');
const auth = require('../middlewares/requireAuth');          // já existe no seu projeto
const roles = require('../middlewares/requireRole');         // se você já tem; senão cria um minimal
const requireAuth = (typeof auth === 'function') ? auth : (auth && auth.requireAuth);
const requireAdmin = roles?.requireRole ? roles.requireRole('admin') : (req,res,next)=>{
  if (req.session?.user?.role === 'admin') return next();
  return res.status(403).json({ error: 'admin only' });
};

// listagem geral para os cards
router.get('/api/ai/insights', requireAuth, requireAdmin, listInsights);
// detalhe (serve para o comparador também; chame duas vezes com ids diferentes)
router.get('/api/ai/insights/:id', requireAuth, requireAdmin, getInsight);

// endpoint opcional para recomputar (útil em dev)
router.post('/api/ai/insights/recompute', requireAuth, requireAdmin, async (req,res,next)=>{
  try{
    const child = require('child_process');
    child.execFile(process.execPath, ['backend/scripts/recompute_insights.js'], (err, stdout, stderr)=>{
      if (err) return res.status(500).json({ error: 'job failed', detail: stderr?.toString() });
      res.json({ ok:true, log: stdout?.toString() });
    });
  }catch(e){ next(e); }
});

module.exports = router;
