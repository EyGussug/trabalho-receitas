const validator = require('validator');
const { sanitizeName, sanitizeEmail, sanitizePassword } = require('../utils/sanitize');
const VALID_ROLES = ['user', 'admin'];

function validateCreate(req, res, next) {
  const body = req.body || {};
  const name = sanitizeName(body.name);
  const email = sanitizeEmail(body.email);
  const password = sanitizePassword(body.password);
  const role = (body.role || 'user').toString().toLowerCase().trim();

  const errors = {};
  if (!name || name.length < 2) errors.name = 'Nome deve ter pelo menos 2 caracteres.';
  if (!email || !require('validator').isEmail(email)) errors.email = 'E-mail inválido.';
  if (!password || password.length < 6) errors.password = 'Senha deve ter pelo menos 6 caracteres.';
  if (!VALID_ROLES.includes(role)) errors.role = 'Papel inválido.';

  if (Object.keys(errors).length) {
    return res.status(400).json({ error: true, message: 'Dados inválidos', fieldErrors: errors });
  }
  req.bodySanitized = { name, email, password, role };
  next();
}

function validateUpdate(req, res, next) {
  const body = req.body || {};
  const name = body.name != null ? sanitizeName(body.name) : undefined;
  const email = body.email != null ? sanitizeEmail(body.email) : undefined;
  const password = body.password != null ? sanitizePassword(body.password) : undefined;
  const role = body.role != null ? String(body.role).toLowerCase().trim() : undefined;

  const errors = {};
  if (name !== undefined && name.length > 0 && name.length < 2) errors.name = 'Nome deve ter pelo menos 2 caracteres.';
  if (email !== undefined && (email.length === 0 || !require('validator').isEmail(email))) errors.email = 'E-mail inválido.';
  if (password !== undefined && password.length > 0 && password.length < 6) errors.password = 'Senha deve ter pelo menos 6 caracteres.';
  if (role !== undefined && !VALID_ROLES.includes(role)) errors.role = 'Papel inválido.';

  if (Object.keys(errors).length) {
    return res.status(400).json({ error: true, message: 'Dados inválidos', fieldErrors: errors });
  }
  req.bodySanitized = { name, email, password, role };
  next();
}

module.exports = { validateCreate, validateUpdate };
