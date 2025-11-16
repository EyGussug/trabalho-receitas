module.exports = function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: true, message: 'Acesso negado: privilégio insuficiente' });
    }
    next();
  };
};
