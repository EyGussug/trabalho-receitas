// backend/app/middlewares/notFound.js
const { HttpError } = require('../utils/httpError');
module.exports = function notFound(req, res, next) {
  next(HttpError.notFound('Endpoint não encontrado'));
};
