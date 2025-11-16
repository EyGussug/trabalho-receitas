const express = require('express');
const auth = require('./auth.routes');
const users = require('./user.routes');

const router = express.Router();

router.use('/auth', auth);
router.use('/users', users);
router.use('/audit', require('./audit.routes'));

router.get('/health', (req, res) => res.json({ ok: true }));

if (process.env.NODE_ENV !== 'production') {
  router.use('/debug', require('./debug.routes'));
}

module.exports = router;
