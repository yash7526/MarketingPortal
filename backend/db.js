/**
 * db.js
 * Initialises the SQLite database, creates tables, and seeds default data.
 * Wraps the callback-based sqlite3 package in a thin promise API.
 *
 * Exported API:
 *   db.run(sql, params)          → Promise<{ lastID, changes }>
 *   db.get(sql, params)          → Promise<row | undefined>
 *   db.all(sql, params)          → Promise<row[]>
 *   db.ready                     → Promise (resolves once schema + seed are done)
 */

require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const bcrypt  = require('bcryptjs');
const path    = require('path');

const DB_PATH = path.join(__dirname, 'portal.db');
const raw     = new sqlite3.Database(DB_PATH, err => {
  if (err) { console.error('[db] Failed to open:', err.message); process.exit(1); }
  console.log('[db] Connected to portal.db');
});

/* ══════════════════════════════════════════════════════════════
   PROMISE WRAPPERS
══════════════════════════════════════════════════════════════ */
const db = {
  run: (sql, params = []) => new Promise((resolve, reject) => {
    raw.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  }),

  get: (sql, params = []) => new Promise((resolve, reject) => {
    raw.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  }),

  all: (sql, params = []) => new Promise((resolve, reject) => {
    raw.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  }),

  /** Expose raw for serialise / PRAGMA */
  _raw: raw,
};

/* ══════════════════════════════════════════════════════════════
   SCHEMA + SEED
══════════════════════════════════════════════════════════════ */
db.ready = (async () => {
  // Enable WAL mode
  await db.run('PRAGMA journal_mode = WAL');
  // Enforce declared foreign keys (e.g. profile_edits ON DELETE CASCADE) — off by default in SQLite
  await db.run('PRAGMA foreign_keys = ON');

  // Create tables
  await db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      email      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      password   TEXT    NOT NULL,
      role       TEXT    NOT NULL DEFAULT 'Workspace member',
      team       TEXT    NOT NULL DEFAULT 'Marketing',
      status     TEXT    NOT NULL DEFAULT 'Active',
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS assets (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT    NOT NULL,
      category    TEXT    NOT NULL,
      keywords    TEXT    NOT NULL DEFAULT '',
      filename    TEXT    NOT NULL DEFAULT '',
      filepath    TEXT    NOT NULL DEFAULT '',
      mimetype    TEXT    NOT NULL DEFAULT '',
      size        INTEGER NOT NULL DEFAULT 0,
      uploaded_by INTEGER REFERENCES users(id),
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  await db.run('CREATE INDEX IF NOT EXISTS idx_assets_category ON assets(category)');
  await db.run('CREATE INDEX IF NOT EXISTS idx_assets_uploaded_by ON assets(uploaded_by)');

  // Folders: a named subfolder nested inside one of the fixed top-level
  // categories (e.g. "Factory & events" → "Dealer Summit 2026"), so an
  // event's assets can be grouped independently of upload order.
  await db.run(`
    CREATE TABLE IF NOT EXISTS folders (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT    NOT NULL,
      category   TEXT    NOT NULL,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE(category, name COLLATE NOCASE)
    )
  `);
  await db.run('CREATE INDEX IF NOT EXISTS idx_folders_category ON folders(category)');

  // Migration: assets predate folders, so add the column if it isn't there yet.
  const assetCols = await db.all('PRAGMA table_info(assets)');
  if (!assetCols.some(c => c.name === 'folder_id')) {
    await db.run('ALTER TABLE assets ADD COLUMN folder_id INTEGER REFERENCES folders(id) ON DELETE SET NULL');
    console.log('[db] Migrated: added assets.folder_id');
  }
  await db.run('CREATE INDEX IF NOT EXISTS idx_assets_folder_id ON assets(folder_id)');

  await db.run(`
    CREATE TABLE IF NOT EXISTS profile_edits (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT,
      role       TEXT,
      team       TEXT,
      updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
    )
  `);

  /* ── Seed users ──────────────────────────────────────────── */
  const userCount = await db.get('SELECT COUNT(*) AS n FROM users');
  if (userCount.n === 0) {
    const defaults = [
      { name: 'Inverted Energy', email: 'user@inverted.in',  pw: 'inverted123', role: 'Workspace member', team: 'Marketing',            status: 'Active' },
      { name: 'Admin User',      email: 'admin@inverted.in', pw: 'admin123',    role: 'Administrator',    team: 'Marketing operations', status: 'Active' },
    ];
    for (const u of defaults) {
      const hashed = bcrypt.hashSync(u.pw, 10);
      await db.run(
        'INSERT INTO users (name, email, password, role, team, status) VALUES (?, ?, ?, ?, ?, ?)',
        [u.name, u.email, hashed, u.role, u.team, u.status]
      );
    }
    console.log('[db] Seeded default users.');
  }

  /* ── Seed assets ─────────────────────────────────────────── */
  const assetCount = await db.get('SELECT COUNT(*) AS n FROM assets');
  if (assetCount.n === 0) {
    const catalogue = [
      ['SIMBA — Launch Film',       'Videos',           'simba electric vehicle launch film product campaign'],
      ['Power that moves you',      'Videos',           'campaign ev power motion brand'],
      ['Fast charging, simply',     'Videos',           'charging ev fast product video'],
      ['SIMBA on the road',         'Photos',           'simba road product photography lifestyle'],
      ['Factory / Assembly Line',   'Photos',           'factory assembly manufacturing production'],
      ['The people behind it',      'Photos',           'people team employees portrait'],
      ['EV Range Brochure',         'Collaterals',      'ev range brochure sales charging product'],
      ['SIMBA product sheet',       'Collaterals',      'simba product sheet sales'],
      ['Fleet solutions guide',     'Collaterals',      'fleet solutions guide b2b'],
      ['Brand Guidelines',          'Brand assets',     'brand identity logo typography colour guidelines'],
      ['Primary logo pack',         'Brand assets',     'logo primary pack zip brand'],
      ['Inverted typography',       'Brand assets',     'typography fonts zip brand'],
      ['SIMBA launch carousel',     'Social media',     'simba launch instagram carousel social'],
      ['Range reveal story',        'Social media',     'range reveal story instagram video'],
      ['Charge smarter post',       'Social media',     'charge linkedin post social'],
      ['Company overview',          'Presentations',    'company overview corporate deck pptx'],
      ['SIMBA sales deck',          'Presentations',    'simba sales presentation pptx'],
      ['Dealer training deck',      'Presentations',    'dealer training pptx'],
      ['SIMBA reveal night',        'Factory & events', 'simba reveal night event launch'],
      ['Dealer summit 2025',        'Factory & events', 'dealer summit event 2025'],
      ['SIMBA product renders',     'Product assets',   'simba renders product png 3d'],
      ['Technical specifications',  'Product assets',   'technical specs pdf product'],
      ['SIMBA colourways',          'Product assets',   'simba colourways photography product'],
    ];
    for (const [title, category, keywords] of catalogue) {
      await db.run(
        'INSERT INTO assets (title, category, keywords) VALUES (?, ?, ?)',
        [title, category, keywords]
      );
    }
    console.log('[db] Seeded default assets.');
  }

  console.log('[db] Schema ready.');
})();

module.exports = db;
