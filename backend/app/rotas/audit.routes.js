const express = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const AuditController = require('../controles/AuditController');

const router = express.Router();
router.use(requireAuth, requireRole('admin'));
router.get('/', AuditController.list);
module.exports = router;
