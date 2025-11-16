const { createComment, listComments } = require('../modelos/commentsModel');
const { analyzeComment } = require('../ai/commentAnalyzer');
const { pushNotification } = require('../modelos/notificationsModel');

async function postComment(req, res, next) {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'Auth required' });

    const recipeId = parseInt(req.params.id, 10);
    const body = (req.body.body || '').trim();
    if (body.length < 3) return res.status(400).json({ error: 'Comentário muito curto' });

    const { sentiment, toxicity, intent } = analyzeComment(body);
    await createComment({ recipeId, userKey: user.email, body, sentiment, toxicity, intent });

    if (toxicity || sentiment < -0.6) {
      await pushNotification({
        userKey: 'admin',
        type: 'admin_alert',
        payload: { recipeId, user: user.email, sentiment, toxicity, excerpt: body.slice(0,140) }
      });
    }

    await pushNotification({ userKey: '*', type: 'digest', payload: { kind:'feedback_hint', recipeId } });
    res.json({ ok: true });
  } catch (e) { next(e); }
}

async function getComments(req, res, next) {
  try {
    const recipeId = parseInt(req.params.id, 10);
    const comments = await listComments({ recipeId, limit: 50 });
    res.json({ comments });
  } catch (e) { next(e); }
}

module.exports = { postComment, getComments };
