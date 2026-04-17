/**
 * Exposes common values to every view so layouts/partials don't crash
 * when a key is missing (e.g. flash on pre-auth pages).
 */
module.exports = function locals(req, res, next) {
  res.locals.currentUser = req.session?.user || null;
  res.locals.currentPath = req.path;
  res.locals.flash = {
    success: req.flash ? req.flash('success') : [],
    error:   req.flash ? req.flash('error')   : [],
    info:    req.flash ? req.flash('info')    : []
  };
  res.locals.appName = 'Atlas WhatsUp';
  next();
};
