require('dotenv').config();

const path = require('path');
const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');
const { Server: SocketIOServer } = require('socket.io');

const { pool } = require('./config/database');
const locals = require('./middleware/locals');

const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const SESSION_NAME = process.env.SESSION_NAME || 'atlas_whatsup_sid';

// ---------------------------------------------------------------------------
// View engine
// ---------------------------------------------------------------------------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('sessionName', SESSION_NAME);

app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);

// ---------------------------------------------------------------------------
// Core middleware
// ---------------------------------------------------------------------------
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Trust reverse proxy so secure cookies work behind nginx/cloudflare.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

// ---------------------------------------------------------------------------
// Session store (backed by MySQL, same pool as the app)
// ---------------------------------------------------------------------------
const sessionStore = new MySQLStore({
  clearExpired: true,
  checkExpirationInterval: 15 * 60 * 1000,
  expiration: Number(process.env.SESSION_MAX_AGE_MS || 24 * 60 * 60 * 1000),
  createDatabaseTable: false, // table created via migration
  schema: {
    tableName: 'whats_up_sessions',
    columnNames: { session_id: 'session_id', expires: 'expires', data: 'data' }
  }
}, pool);

app.use(session({
  name: SESSION_NAME,
  secret: process.env.SESSION_SECRET || 'dev-only-change-me',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: Number(process.env.SESSION_MAX_AGE_MS || 24 * 60 * 60 * 1000)
  }
}));

app.use(flash());
app.use(locals);

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.get('/', (req, res) => {
  if (req.session?.user) return res.redirect('/dashboard');
  return res.redirect('/auth/login');
});

app.use('/auth', authRoutes);
app.use('/dashboard', dashboardRoutes);

app.get('/healthz', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (err) {
    res.status(503).json({ ok: false, error: err.message });
  }
});

// 404
app.use((req, res) => {
  if (req.accepts('html')) {
    req.flash && req.flash('error', `Page not found: ${req.originalUrl}`);
    return res.redirect(req.session?.user ? '/dashboard' : '/auth/login');
  }
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('[error]', err);
  if (res.headersSent) return;
  if (req.accepts('html')) {
    req.flash && req.flash('error', 'Something went wrong. Please try again.');
    return res.status(500).redirect('back');
  }
  res.status(500).json({ error: 'Internal server error' });
});

// ---------------------------------------------------------------------------
// HTTP + Socket.io (kept minimal for Phase 1; real handlers land in Phase 2+)
// ---------------------------------------------------------------------------
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: false } });
app.set('io', io);

io.on('connection', (socket) => {
  // Namespaced rooms per tenant will be wired up when the inbox ships.
  socket.on('disconnect', () => {});
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Atlas WhatsUp listening on http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down.`);
    server.close(() => {});
    try { await pool.end(); } catch (_) {}
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = { app, server, io };
