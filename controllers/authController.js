const bcrypt = require('bcrypt');
const { withTransaction } = require('../config/database');
const Tenant = require('../models/Tenant');
const User = require('../models/User');

const BCRYPT_ROUNDS = 12;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validateRegister({ businessName, fullName, email, password }) {
  const errors = [];
  if (!businessName || businessName.trim().length < 2) errors.push('Business name is required.');
  if (!fullName || fullName.trim().length < 2) errors.push('Your name is required.');
  if (!EMAIL_RE.test(email)) errors.push('A valid email is required.');
  if (!password || password.length < 8) errors.push('Password must be at least 8 characters.');
  return errors;
}

exports.getRegister = (req, res) => {
  if (req.session?.user) return res.redirect('/dashboard');
  res.render('auth/register', { title: 'Create your workspace', layout: 'layouts/auth', form: {} });
};

exports.postRegister = async (req, res, next) => {
  try {
    const businessName = (req.body.businessName || '').trim();
    const fullName     = (req.body.fullName || '').trim();
    const email        = normalizeEmail(req.body.email);
    const password     = req.body.password || '';

    const errors = validateRegister({ businessName, fullName, email, password });
    const existing = await User.findByEmail(email);
    if (existing) errors.push('An account with that email already exists.');

    if (errors.length) {
      errors.forEach(e => req.flash('error', e));
      return res.status(400).render('auth/register', {
        title: 'Create your workspace',
        layout: 'layouts/auth',
        form: { businessName, fullName, email }
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const { userId, tenantId } = await withTransaction(async (conn) => {
      const tenantId = await Tenant.create(conn, { businessName });
      const userId = await User.create(conn, {
        tenantId,
        email,
        passwordHash,
        fullName,
        role: 'admin'
      });
      return { userId, tenantId };
    });

    req.session.user = {
      id: userId,
      tenantId,
      email,
      fullName,
      role: 'admin'
    };

    req.flash('success', `Welcome, ${fullName}! Your workspace is ready.`);
    req.session.save(() => res.redirect('/dashboard'));
  } catch (err) {
    next(err);
  }
};

exports.getLogin = (req, res) => {
  if (req.session?.user) return res.redirect('/dashboard');
  res.render('auth/login', { title: 'Sign in', layout: 'layouts/auth', form: {} });
};

exports.postLogin = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password || '';

    const user = await User.findByEmail(email);
    const ok = user && user.is_active && await bcrypt.compare(password, user.password_hash);

    if (!ok) {
      req.flash('error', 'Invalid email or password.');
      return res.status(401).render('auth/login', { title: 'Sign in', layout: 'layouts/auth', form: { email } });
    }

    req.session.user = {
      id: user.id,
      tenantId: user.tenant_id,
      email: user.email,
      fullName: user.full_name,
      role: user.role
    };

    await User.touchLastLogin(user.id);

    const redirectTo = req.session.returnTo || '/dashboard';
    delete req.session.returnTo;
    req.flash('success', `Welcome back, ${user.full_name.split(' ')[0]}.`);
    req.session.save(() => res.redirect(redirectTo));
  } catch (err) {
    next(err);
  }
};

exports.postLogout = (req, res) => {
  const cookieName = req.app.get('sessionName') || 'atlas_whatsup_sid';
  req.session.destroy(() => {
    res.clearCookie(cookieName);
    res.redirect('/auth/login');
  });
};
