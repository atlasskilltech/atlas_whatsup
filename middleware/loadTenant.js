const Tenant = require('../models/Tenant');

/**
 * Attaches the authenticated user's tenant to `req.tenant` and `res.locals.tenant`.
 * Must run after requireAuth.
 */
module.exports = async function loadTenant(req, res, next) {
  try {
    const tenantId = req.session?.user?.tenantId;
    if (!tenantId) {
      return res.status(401).json({ error: 'No tenant in session' });
    }

    const tenant = await Tenant.findById(tenantId);
    if (!tenant) {
      req.session.destroy(() => res.redirect('/auth/login'));
      return;
    }

    req.tenant = tenant;
    res.locals.tenant = tenant;
    next();
  } catch (err) {
    next(err);
  }
};
