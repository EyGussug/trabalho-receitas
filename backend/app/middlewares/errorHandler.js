// backend/app/middlewares/errorHandler.js
const { HttpError } = require('../utils/httpError');

function normalize(err) {
  if (err && (err.code === 'EBADCSRFTOKEN' || err.message?.toLowerCase()?.includes('csrf'))) {
    return new HttpError(403, 'Falha de verificação CSRF. Atualize a página e tente novamente.', 'CSRF_FAILED');
  }
  if (err instanceof HttpError) return err;
  if (err && err.fieldErrors) {
    return new HttpError(400, 'Dados inválidos', 'BAD_REQUEST', err.fieldErrors);
  }
  return new HttpError(500, 'Erro interno', 'INTERNAL_ERROR');
}

module.exports = function errorHandler(err, req, res, next) {
  const e = normalize(err);
  const payload = {
    level: e.status >= 500 ? 'error' : 'warn',
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
    status: e.status,
    code: e.code,
    message: err?.message || e.message,
  };
  if (e.fieldErrors) payload.fieldErrors = e.fieldErrors;
  if (process.env.NODE_ENV !== 'production' && e.status >= 500) {
    payload.stack = err?.stack;
  } 
  console[e.status >= 500 ? 'error' : 'warn']('[error]', payload);

  const body = {
    error: true,
    message: e.message,
    code: e.code,
    requestId: req.id,
    ...(e.fieldErrors ? { fieldErrors: e.fieldErrors } : {}),
  };
  if (process.env.NODE_ENV !== 'production' && e.status >= 500) {
  body.stack = err?.stack;
  }
  res.status(e.status).json(body);
};
