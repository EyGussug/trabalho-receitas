const validator = require('validator');
const { sanitizeName, sanitizeEmail, sanitizePassword } = require('../utils/sanitize');

function validateRegister(req, res, next) {
  const body = req.body || {};
  const name = sanitizeName(body.name);
  const email = sanitizeEmail(body.email);
  const password = sanitizePassword(body.password);

  const errors = {};
  if (!name || name.length < 2) errors.name = 'Nome deve ter pelo menos 2 caracteres.';
  if (!email || !validator.isEmail(email)) errors.email = 'E-mail inválido.';
  if (!password || password.length < 6) errors.password = 'Senha deve ter pelo menos 6 caracteres.';

  if (Object.keys(errors).length) {
    return res.status(400).json({ error: true, message: 'Dados inválidos', fieldErrors: errors });
  }
  req.bodySanitized = { name, email, password };
  next();
}

function validateLogin(req, res, next) {
  const body = req.body || {};
  const email = sanitizeEmail(body.email);
  const password = sanitizePassword(body.password);

  const errors = {};
  if (!email || !validator.isEmail(email)) errors.email = 'E-mail inválido.';
  if (!password) errors.password = 'Informe a senha.';

  if (Object.keys(errors).length) {
    return res.status(400).json({ error: true, message: 'Dados inválidos', fieldErrors: errors });
  }
  req.bodySanitized = { email, password };
  next();
}

module.exports = { validateRegister, validateLogin };
