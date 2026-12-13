function requireLogin(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'log in first' });
  next();
}


function requireAdmin(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'log in first' });
  if (req.session.role !== 'admin') return res.status(403).json({ error: 'access denied' });
  next();
}

module.exports = { requireLogin, requireAdmin };