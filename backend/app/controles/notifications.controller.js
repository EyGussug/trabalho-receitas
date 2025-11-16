const { listForUser, markRead, markAllRead } = require('../modelos/notificationsModel');

async function getMyNotifications(req, res, next) {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'Auth required' });
    const items = await listForUser(user.email, { onlyUnread:false, limit:30 });
    res.json({ items });
  } catch (e) { next(e); }
}

async function postRead(req, res, next) {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'Auth required' });
    const ok = await markRead(user.email, parseInt(req.params.id,10));
    res.json({ ok });
  } catch (e) { next(e); }
}

async function postReadAll(req, res, next) {
  try {
    const user = req.session.user;
    if (!user) return res.status(401).json({ error: 'Auth required' });
    await markAllRead(user.email);
    res.json({ ok:true });
  } catch (e) { next(e); }
}

module.exports = { getMyNotifications, postRead, postReadAll };
