// backend/app/rotas/user.routes.js
const express = require('express');
const UserController = require('../controles/UserController');
const requireAuth = require('../middlewares/requireAuth');
const requireRole = require('../middlewares/requireRole');
const { validateCreate, validateUpdate } = require('../validadores/user');

const router = express.Router();

// todas as rotas daqui exigem admin logado
router.use(requireAuth, requireRole('admin'));

// GET /api/users
router.get('/', UserController.list);

// POST /api/users
router.post('/', validateCreate, UserController.create);

// GET /api/users/:id
router.get('/:id', UserController.get);

// PUT /api/users/:id
router.put('/:id', validateUpdate, UserController.update);

// DELETE /api/users/:id
router.delete('/:id', UserController.remove);

module.exports = router;
