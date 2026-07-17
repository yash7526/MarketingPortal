/**
 * routes/assets.js
 * Asset catalogue endpoints with Multer file upload.
 *
 * GET    /api/assets          — list all assets (any signed-in user)
 * GET    /api/assets/:id      — single asset info
 * GET    /api/assets/:id/file — download the uploaded file
 * POST   /api/assets          — upload a new asset (admin only)
 * DELETE /api/assets/:id      — remove an asset (admin only)
 */

const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const db      = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/* ── File storage config ──────────────────────────────────────── */
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename:    (_req, file, cb) => {
    // Prefix with timestamp to avoid collisions
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/svg+xml', 'image/webp',
  'video/mp4',
  'application/pdf',
  'application/zip', 'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/postscript',
  'application/octet-stream', // generic fallback (AI, EPS, PSD)
]);

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
    cb(new Error(`File type ${file.mimetype} is not allowed.`));
  },
});

const ASSET_COLUMNS = 'id, title, category, keywords, filename, mimetype, size, uploaded_by, folder_id, created_at';

/**
 * Validate an incoming folder_id against the target category. Returns the
 * resolved id (or null), or throws { status, message } for the caller to
 * turn into an HTTP error — folders must belong to the category an asset
 * is filed under, so browsing by category+folder stays consistent.
 */
const resolveFolderId = async (folderId, category) => {
  if (!folderId) return null;
  const folder = await db.get('SELECT * FROM folders WHERE id = ?', [folderId]);
  if (!folder) throw { status: 400, message: 'Folder not found.' };
  if (folder.category !== category) throw { status: 400, message: 'Folder does not belong to the selected category.' };
  return folder.id;
};

/* ── GET /api/assets ──────────────────────────────────────────── */
router.get('/', requireAuth, async (req, res) => {
  try {
    const { category, q, folder_id } = req.query;
    let sql = `SELECT ${ASSET_COLUMNS} FROM assets`;
    const args = [];
    const clauses = [];

    if (category)  { clauses.push('category = ?');  args.push(category); }
    if (folder_id) { clauses.push('folder_id = ?');  args.push(folder_id); }
    if (q) {
      clauses.push('(title LIKE ? OR keywords LIKE ? OR category LIKE ?)');
      const term = `%${q}%`;
      args.push(term, term, term);
    }

    if (clauses.length) sql += ' WHERE ' + clauses.join(' AND ');
    sql += ' ORDER BY id DESC';

    const assets = await db.all(sql, args);
    res.json(assets);
  } catch (err) {
    console.error('[assets] GET / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── GET /api/assets/:id ──────────────────────────────────────── */
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const asset = await db.get(`SELECT ${ASSET_COLUMNS} FROM assets WHERE id = ?`, [req.params.id]);

    if (!asset) return res.status(404).json({ error: 'Asset not found.' });
    res.json(asset);
  } catch (err) {
    console.error('[assets] GET /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── GET /api/assets/:id/file — download the actual file ─────── */
router.get('/:id/file', requireAuth, async (req, res) => {
  try {
    const asset = await db.get('SELECT * FROM assets WHERE id = ?', [req.params.id]);
    if (!asset || !asset.filepath) return res.status(404).json({ error: 'File not found.' });

    const abs = path.resolve(asset.filepath);
    if (!fs.existsSync(abs)) return res.status(404).json({ error: 'File has been removed from disk.' });

    res.download(abs, asset.filename);
  } catch (err) {
    console.error('[assets] GET /:id/file error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── POST /api/assets — admin only ───────────────────────────── */
router.post('/', requireAuth, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    const { title, category, keywords, folder_id } = req.body;

    if (!title || !category) {
      // Clean up uploaded file if validation fails
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Title and category are required.' });
    }

    let resolvedFolderId;
    try {
      resolvedFolderId = await resolveFolderId(folder_id, category.trim());
    } catch (err) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(err.status || 400).json({ error: err.message });
    }

    const result = await db.run(
      `INSERT INTO assets (title, category, keywords, filename, filepath, mimetype, size, uploaded_by, folder_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        category.trim(),
        (keywords || '').trim(),
        req.file ? req.file.originalname : '',
        req.file ? req.file.path         : '',
        req.file ? req.file.mimetype     : '',
        req.file ? req.file.size         : 0,
        req.user.id,
        resolvedFolderId,
      ]
    );

    const created = await db.get(`SELECT ${ASSET_COLUMNS} FROM assets WHERE id = ?`, [result.lastID]);

    res.status(201).json(created);
  } catch (err) {
    console.error('[assets] POST / error:', err);
    // Clean up file if DB insert failed
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── POST /api/assets/bulk — admin only ──────────────────────────
   Upload many files at once (e.g. an event's photo dump), each with its
   own title/keywords but a shared category + optional folder.
   multipart fields:
     category   — required, shared across all files
     folder_id  — optional, shared across all files
     meta       — JSON string: [{ title, keywords }, ...], same order as files
     files      — the files themselves (field name "files", repeated)     */
router.post('/bulk', requireAuth, requireAdmin, upload.array('files', 50), async (req, res) => {
  const cleanupFiles = () => (req.files || []).forEach(f => { if (fs.existsSync(f.path)) fs.unlinkSync(f.path); });

  try {
    const { category, folder_id } = req.body;

    if (!category) {
      cleanupFiles();
      return res.status(400).json({ error: 'Category is required.' });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'At least one file is required.' });
    }

    let resolvedFolderId;
    try {
      resolvedFolderId = await resolveFolderId(folder_id, category.trim());
    } catch (err) {
      cleanupFiles();
      return res.status(err.status || 400).json({ error: err.message });
    }

    let meta;
    try { meta = JSON.parse(req.body.meta || '[]'); } catch { meta = null; }
    if (!Array.isArray(meta) || meta.length !== req.files.length) {
      cleanupFiles();
      return res.status(400).json({ error: 'File metadata does not match the number of files.' });
    }

    const created = [];
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const m = meta[i] || {};
      const title = (m.title || file.originalname).toString().trim() || file.originalname;
      const keywords = (m.keywords || '').toString().trim();

      const result = await db.run(
        `INSERT INTO assets (title, category, keywords, filename, filepath, mimetype, size, uploaded_by, folder_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [title, category.trim(), keywords, file.originalname, file.path, file.mimetype, file.size, req.user.id, resolvedFolderId]
      );
      created.push(await db.get(`SELECT ${ASSET_COLUMNS} FROM assets WHERE id = ?`, [result.lastID]));
    }

    res.status(201).json(created);
  } catch (err) {
    console.error('[assets] POST /bulk error:', err);
    cleanupFiles();
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── PUT /api/assets/:id — admin only ────────────────────────── */
router.put('/:id', requireAuth, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    const asset = await db.get('SELECT * FROM assets WHERE id = ?', [req.params.id]);
    if (!asset) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'Asset not found.' });
    }

    const title    = (req.body.title    || '').trim() || asset.title;
    const category = (req.body.category || '').trim() || asset.category;
    const keywords = req.body.keywords !== undefined ? req.body.keywords.trim() : asset.keywords;

    let folderId = asset.folder_id;
    if (req.body.folder_id !== undefined) {
      try {
        folderId = await resolveFolderId(req.body.folder_id, category);
      } catch (err) {
        if (req.file) fs.unlinkSync(req.file.path);
        return res.status(err.status || 400).json({ error: err.message });
      }
    } else if (category !== asset.category && folderId) {
      // Category changed without an explicit folder choice — the old
      // folder (from the old category) is no longer valid, so clear it.
      folderId = null;
    }

    // If a new file was uploaded, replace the old one
    let filename = asset.filename;
    let filepath = asset.filepath;
    let mimetype = asset.mimetype;
    let size     = asset.size;

    if (req.file) {
      // Delete old file from disk
      if (asset.filepath && fs.existsSync(asset.filepath)) {
        fs.unlinkSync(asset.filepath);
      }
      filename = req.file.originalname;
      filepath = req.file.path;
      mimetype = req.file.mimetype;
      size     = req.file.size;
    }

    await db.run(
      `UPDATE assets SET title = ?, category = ?, keywords = ?, filename = ?, filepath = ?, mimetype = ?, size = ?, folder_id = ?
       WHERE id = ?`,
      [title, category, keywords, filename, filepath, mimetype, size, folderId, req.params.id]
    );

    const updated = await db.get(`SELECT ${ASSET_COLUMNS} FROM assets WHERE id = ?`, [req.params.id]);

    res.json(updated);
  } catch (err) {
    console.error('[assets] PUT /:id error:', err);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── DELETE /api/assets/:id — admin only ─────────────────────── */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const asset = await db.get('SELECT * FROM assets WHERE id = ?', [req.params.id]);
    if (!asset) return res.status(404).json({ error: 'Asset not found.' });

    // Delete the physical file if it exists
    if (asset.filepath && fs.existsSync(asset.filepath)) {
      fs.unlinkSync(asset.filepath);
    }

    await db.run('DELETE FROM assets WHERE id = ?', [req.params.id]);
    res.json({ message: 'Asset deleted.' });
  } catch (err) {
    console.error('[assets] DELETE /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── Multer error handler ─────────────────────────────────────── */
router.use((err, _req, res, _next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File is too large. Maximum size is 500 MB.' });
  }
  res.status(400).json({ error: err.message });
});

module.exports = router;
