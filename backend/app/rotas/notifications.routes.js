const express = require('express');
const router = express.Router();

const auth = require('../middlewares/requireAuth');
const { getMyNotifications, postRead, postReadAll } = require('../controles/notifications.controller');

const requireAuth = (typeof auth === 'function') ? auth : (auth && auth.requireAuth);
const pass = (req,res,next)=>next();

router.get('/api/notifications', (requireAuth || pass), getMyNotifications);
router.post('/api/notifications/:id/read', (requireAuth || pass), postRead);
router.post('/api/notifications/read-all', (requireAuth || pass), postReadAll);

module.exports = router;
