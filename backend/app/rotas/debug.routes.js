// backend/app/rotas/debug.routes.js
const express = require('express');
const { HttpError } = require('../utils/httpError');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const router = express.Router();

router.use((req, res, next) => {
  if (process.env.NODE_ENV === 'production') return res.status(404).end();
  next();
});

router.get('/error', (req, res, next) => next(new Error('Erro simulado')));
router.get('/unauth', (req, res, next) => next(HttpError.unauthorized()));
router.get('/forbidden', requireAuth, (req, res, next) => next(HttpError.forbidden()));
router.get('/notfound', (req, res, next) => next(HttpError.notFound()));

module.exports = router;
