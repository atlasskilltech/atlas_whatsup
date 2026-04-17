# Atlas WhatsUp

Multi-tenant WhatsApp Business SaaS platform — Phase 1 foundation.

Node.js + Express, EJS + Tailwind, MySQL (mysql2/promise pool), Socket.io,
BullMQ + Redis, express-session backed by MySQL, bcrypt auth.

Every database table is prefixed `whats_up_` and every data query is scoped
to a `tenant_id`.

## Phase 1 scope

- Project scaffold: `/routes`, `/controllers`, `/models`, `/views`, `/public`,
  `/middleware`, `/services`, `/config`, `/migrations`, `/scripts`
- MySQL schema: `whats_up_tenants`, `whats_up_users`, `whats_up_sessions`
- Connection pool (`config/database.js`) with transaction helper
- Session-based auth with bcrypt and MySQL session store
- Register (creates tenant + admin user in one transaction) / login / logout
- Tailwind-styled EJS layouts (collapsible sidebar, topbar, flash messages)
- Middleware: `requireAuth`, `loadTenant`, `requireRole`
- Dashboard placeholder at `/dashboard`

## Prerequisites

- Node.js >= 18
- MySQL 8.x (or MySQL 5.7+ with utf8mb4)
- Redis 6+ (only required for later phases — not needed to run Phase 1)

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# edit .env with your DB credentials and a strong SESSION_SECRET

# 3. Create the database once
mysql -u root -p -e "CREATE DATABASE atlas_whatsup CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# 4. Run migrations
npm run migrate

# 5. Build Tailwind (one-shot) — or `npm run tailwind:watch` in a second terminal
npm run tailwind

# 6. Start the dev server
npm run dev
```

Open <http://localhost:3000>. You'll be redirected to `/auth/login`.
Click "Create a workspace" to register your first tenant + admin user,
then you'll land on `/dashboard`.

## Environment variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | no | `development` | Set to `production` to enable secure cookies + proxy trust. |
| `PORT` | no | `3000` | HTTP port. |
| `APP_URL` | no | `http://localhost:3000` | Used for absolute URLs later. |
| `SESSION_SECRET` | **yes** | — | Long random string. |
| `SESSION_NAME` | no | `atlas_whatsup_sid` | Cookie name. |
| `SESSION_MAX_AGE_MS` | no | `86400000` | Session lifetime in ms. |
| `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | **yes** | — | MySQL connection. |
| `DB_CONNECTION_LIMIT` | no | `15` | Pool size. |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | later | — | For BullMQ / Socket.io adapter. |
| `WA_API_VERSION` | later | `v20.0` | WhatsApp Cloud API version. |
| `WA_VERIFY_TOKEN` | later | — | Webhook verification token. |

## Project structure

```
.
├── app.js                  # Express + Socket.io entry point
├── config/
│   └── database.js         # mysql2 pool + withTransaction helper
├── controllers/
│   ├── authController.js
│   └── dashboardController.js
├── middleware/
│   ├── requireAuth.js
│   ├── loadTenant.js
│   ├── requireRole.js
│   └── locals.js           # Exposes currentUser/flash/etc. to views
├── migrations/
│   └── 001_init.sql        # whats_up_tenants, whats_up_users, whats_up_sessions
├── models/
│   ├── Tenant.js
│   └── User.js
├── public/
│   ├── css/tailwind.css    # Tailwind source
│   └── css/style.css       # compiled (gitignored)
├── routes/
│   ├── auth.js
│   └── dashboard.js
├── scripts/
│   └── migrate.js          # Runs every *.sql in /migrations
├── services/               # (filled out in later phases: WA, queues, etc.)
└── views/
    ├── layouts/main.ejs    # Sidebar + topbar shell
    ├── layouts/auth.ejs    # Centered card shell
    ├── partials/{sidebar,topbar,flash}.ejs
    ├── auth/{login,register}.ejs
    └── dashboard/index.ejs
```

## Auth flow

- `POST /auth/register` validates input, checks the email is free, hashes the
  password (bcrypt cost 12), and inserts a `whats_up_tenants` row and an
  `admin` user inside a single MySQL transaction (`withTransaction`). The
  session is populated and the user is redirected to `/dashboard`.
- `POST /auth/login` looks up the user by email, verifies with `bcrypt.compare`,
  stamps `last_login_at`, and populates `req.session.user =
  { id, tenantId, email, fullName, role }`.
- `POST /auth/logout` destroys the session and clears the cookie.

## Tenant scoping

Every authenticated route runs through `requireAuth` then `loadTenant`. The
latter reads `req.session.user.tenantId`, loads the tenant row, and attaches
it to both `req.tenant` and `res.locals.tenant`. All data-access queries in
later phases must include `WHERE tenant_id = ?` using the id from the session
(never from user input).

## Role-based access

```js
const requireRole = require('./middleware/requireRole');
router.get('/settings/billing', requireAuth, loadTenant, requireRole(['admin']), handler);
```

## Sessions

`express-mysql-session` is wired to the same `mysql2` pool as the app, writing
to `whats_up_sessions`. The table is created by the migration (not by the
library), so its schema matches our prefixing convention.

## Health check

`GET /healthz` pings MySQL and returns `{ ok: true }` — useful for Docker
liveness / readiness probes.

## Phase 1 smoke test

1. `npm run migrate`
2. `npm run tailwind`
3. `npm run dev`
4. Visit <http://localhost:3000>, register a workspace, then log out and log
   back in. Confirm `whats_up_tenants`, `whats_up_users`, and
   `whats_up_sessions` have rows.
