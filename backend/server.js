/**
 * server.js
 * Main Express application entry point for the Inverted Energy Marketing Portal backend.
 *
 * Start:   node server.js
 * Dev:     npm run dev   (requires nodemon)
 */

require('dotenv').config();

const express = require('express');
const cors    = require('cors');
const helmet  = require('helmet');
const path    = require('path');
const db      = require('./db');

const app  = express();
const PORT = process.env.PORT || 3001;

/* ── Security headers ────────────────────────────────────────── */
// CSP disabled: this API serves no HTML of its own, and a default CSP
// would block the plain file/JSON responses served under /uploads.
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));

/* ── CORS ─────────────────────────────────────────────────────── */
// Always allow localhost (dev) and file:// (origin-less) requests. In
// production, also set ALLOWED_ORIGINS to a comma-separated list of the
// real domain(s) the frontend is served from, e.g.:
//   ALLOWED_ORIGINS=https://portal.example.com,https://admin.example.com
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (file://, Postman, etc.), localhost,
    // and any origin explicitly listed in ALLOWED_ORIGINS.
    if (!origin || LOCAL_ORIGIN.test(origin) || ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    callback(new Error('CORS: origin not allowed'));
  },
  methods:        ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials:    true,
}));

/* ── Body parsers ─────────────────────────────────────────────── */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ── Serve uploaded files statically ─────────────────────────── */
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

/* ── API routes ───────────────────────────────────────────────── */
app.use('/api',         require('./routes/auth'));    // /api/login, /api/logout, /api/me
app.use('/api/users',   require('./routes/users'));
app.use('/api/assets',  require('./routes/assets'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/folders', require('./routes/folders'));

/* ── Health check ─────────────────────────────────────────────── */
app.get('/api/health', (_req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

/* ── 404 catch-all for unknown API routes ─────────────────────── */
app.use('/api', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));

/* ── Global error handler ─────────────────────────────────────── */
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

/* ── Start only after DB schema + seed are ready ─────────────── */
db.ready
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n  Inverted Energy Portal — Backend`);
      console.log(`  Listening on http://localhost:${PORT}`);
      console.log(`  Health: http://localhost:${PORT}/api/health\n`);
    });
  })
  .catch(err => {
    console.error('[server] Database initialisation failed:', err);
    process.exit(1);
  });
