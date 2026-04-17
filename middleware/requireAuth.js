/**
 * Blocks unauthenticated requests.
 * Session shape: { user: { id, tenantId, role, email, fullName } }
 */
module.exports = function requireAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) {
    return next();
  }

  if (req.method === 'GET' && req.accepts('html')) {
    req.session.returnTo = req.originalUrl;
    req.flash && req.flash('error', 'Please sign in to continue.');
    return res.redirect('/auth/login');
  }

  return res.status(401).json({ error: 'Unauthorized' });
};
