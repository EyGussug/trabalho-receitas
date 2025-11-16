const express = require('express');
const AuthController = require('../controles/AuthController');
const requireAuth = require('../middlewares/requireAuth');
const { validateRegister, validateLogin } = require('../validadores/auth');

const router = express.Router();
router.post('/register', validateRegister, AuthController.register);
router.post('/login', validateLogin, AuthController.login);
router.get('/me', requireAuth, AuthController.me);
router.post('/logout', requireAuth, AuthController.logout);
module.exports = router;
