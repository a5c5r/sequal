function isAuthenticated(req, res, next) {
  if (req.session && req.session.userId) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

function isOwner(req, res, next) {
  if (req.session && req.session.role === 'owner') return next();
  res.status(403).json({ error: 'Forbidden: Owner only' });
}

function isAdmin(req, res, next) {
  if (req.session && (req.session.role === 'owner' || req.session.role === 'admin')) return next();
  res.status(403).json({ error: 'Forbidden: Admins only' });
}

module.exports = { isAuthenticated, isOwner, isAdmin };
