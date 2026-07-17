/**
 * routes/folders.js
 * Folders nest inside a top-level asset category (e.g. "Factory & events" →
 * "Dealer Summit 2026") so an event's assets can be grouped and browsed
 * independently of upload order.
 *
 * GET    /api/folders          — list folders (+asset_count), optional ?category= filter
 * POST   /api/folders          — create a folder (admin only)
 * PUT    /api/folders/:id      — rename a folder (admin only)
 * DELETE /api/folders/:id      — delete a folder (admin only); its assets are
 *                                 unfiled (folder_id set to null), not deleted
 */

const express = require('express');
const db      = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

/* ── GET /api/folders ─────────────────────────────────────────── */
router.get('/', requireAuth, async (req, res) => {
  try {
    const { category } = req.query;
    let sql = `
      SELECT f.id, f.name, f.category, f.created_by, f.created_at, COUNT(a.id) AS asset_count
      FROM folders f
      LEFT JOIN assets a ON a.folder_id = f.id`;
    const args = [];
    if (category) {
      sql += ' WHERE f.category = ?';
      args.push(category);
    }
    sql += ' GROUP BY f.id ORDER BY f.name COLLATE NOCASE';
    const folders = await db.all(sql, args);
    res.json(folders);
  } catch (err) {
    console.error('[folders] GET / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── POST /api/folders — admin only ─────────────────────────────── */
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, category } = req.body;
    if (!name || !name.trim() || !category) {
      return res.status(400).json({ error: 'Folder name and category are required.' });
    }

    const existing = await db.get(
      'SELECT id FROM folders WHERE category = ? AND name = ? COLLATE NOCASE',
      [category, name.trim()]
    );
    if (existing) {
      return res.status(409).json({ error: 'A folder with that name already exists in this category.' });
    }

    const result = await db.run(
      'INSERT INTO folders (name, category, created_by) VALUES (?, ?, ?)',
      [name.trim(), category, req.user.id]
    );
    const created = await db.get(
      'SELECT id, name, category, created_by, created_at FROM folders WHERE id = ?',
      [result.lastID]
    );
    res.status(201).json(created);
  } catch (err) {
    console.error('[folders] POST / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── PUT /api/folders/:id — admin only (rename) ──────────────────── */
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Folder name is required.' });
    }

    const folder = await db.get('SELECT * FROM folders WHERE id = ?', [req.params.id]);
    if (!folder) return res.status(404).json({ error: 'Folder not found.' });

    const existing = await db.get(
      'SELECT id FROM folders WHERE category = ? AND name = ? COLLATE NOCASE AND id != ?',
      [folder.category, name.trim(), folder.id]
    );
    if (existing) {
      return res.status(409).json({ error: 'A folder with that name already exists in this category.' });
    }

    await db.run('UPDATE folders SET name = ? WHERE id = ?', [name.trim(), folder.id]);
    const updated = await db.get(
      `SELECT f.id, f.name, f.category, f.created_by, f.created_at, COUNT(a.id) AS asset_count
       FROM folders f LEFT JOIN assets a ON a.folder_id = f.id
       WHERE f.id = ? GROUP BY f.id`,
      [folder.id]
    );
    res.json(updated);
  } catch (err) {
    console.error('[folders] PUT /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── DELETE /api/folders/:id — admin only ───────────────────────── */
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const folder = await db.get('SELECT id FROM folders WHERE id = ?', [req.params.id]);
    if (!folder) return res.status(404).json({ error: 'Folder not found.' });

    const { changes } = await db.run('UPDATE assets SET folder_id = NULL WHERE folder_id = ?', [req.params.id]);
    await db.run('DELETE FROM folders WHERE id = ?', [req.params.id]);

    res.json({ message: 'Folder deleted.', unfiled: changes });
  } catch (err) {
    console.error('[folders] DELETE /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
