// backend/app/utils/httpError.js
class HttpError extends Error {
  constructor(status = 500, message = 'Erro interno', code = 'INTERNAL_ERROR', fieldErrors = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    if (fieldErrors) this.fieldErrors = fieldErrors;
  }
  static badRequest(msg='Dados inválidos', fieldErrors=null){ return new HttpError(400,msg,'BAD_REQUEST',fieldErrors); }
  static unauthorized(msg='Não autenticado'){ return new HttpError(401,msg,'UNAUTHENTICATED'); }
  static forbidden(msg='Acesso negado'){ return new HttpError(403,msg,'FORBIDDEN'); }
  static notFound(msg='Recurso não encontrado'){ return new HttpError(404,msg,'NOT_FOUND'); }
}
module.exports = { HttpError };
