// backend/app/controles/AuditController.js
const Audit = require('../modelos/Audit');

const AuditController = {
  async list(req, res, next) {
    try {
      const page = parseInt(req.query.page || '1', 10);
      const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize || '20', 10)));
      const result = await Audit.list({ page, pageSize });
      return res.json(result);
    } catch (e) { next(e); }
  }
};

module.exports = AuditController;
