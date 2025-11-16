module.exports = function requireAuth(req, res, next) {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ error: true, message: 'Não autenticado' });
  req.user = user;
  next();
};
