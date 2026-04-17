/**
 * Role gate. Usage: router.get('/x', requireRole(['admin']), handler)
 */
module.exports = function requireRole(allowed) {
  const roles = Array.isArray(allowed) ? allowed : [allowed];
  return function (req, res, next) {
    const role = req.session?.user?.role;
    if (role && roles.includes(role)) return next();

    if (req.accepts('html')) {
      req.flash && req.flash('error', 'You do not have permission to view that page.');
      return res.redirect('/dashboard');
    }
    return res.status(403).json({ error: 'Forbidden' });
  };
};
