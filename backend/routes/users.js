/**
 * routes/users.js
 * Admin-only CRUD for the users table.
 *
 * GET    /api/users          — list all users
 * GET    /api/users/:id      — get a single user
 * POST   /api/users          — create a new user
 * PUT    /api/users/:id      — update a user
 * DELETE /api/users/:id      — delete a user
 */

const express = require('express');
const bcrypt  = require('bcryptjs');
const db      = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// All user routes require authentication + admin role
router.use(requireAuth, requireAdmin);

/* ── GET /api/users ───────────────────────────────────────────── */
router.get('/', async (req, res) => {
  try {
    // Left-join profile_edits so the admin list reflects a user's own
    // display-name change (role/team are admin-only fields and always
    // come straight from the users table — see routes/profile.js).
    const users = await db.all(
      `SELECT u.id, COALESCE(p.name, u.name) AS name, u.email, u.role, u.team, u.status, u.created_at
       FROM users u
       LEFT JOIN profile_edits p ON p.user_id = u.id
       ORDER BY u.id`
    );
    res.json(users);
  } catch (err) {
    console.error('[users] GET / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── GET /api/users/:id ───────────────────────────────────────── */
router.get('/:id', async (req, res) => {
  try {
    const user = await db.get(
      `SELECT u.id, COALESCE(p.name, u.name) AS name, u.email, u.role, u.team, u.status, u.created_at
       FROM users u
       LEFT JOIN profile_edits p ON p.user_id = u.id
       WHERE u.id = ?`,
      [req.params.id]
    );

    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(user);
  } catch (err) {
    console.error('[users] GET /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── POST /api/users ──────────────────────────────────────────── */
router.post('/', async (req, res) => {
  try {
    const { name, email, password, role, team, status } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }

    // Check for duplicate email
    const existing = await db.get(
      'SELECT id FROM users WHERE email = ? COLLATE NOCASE',
      [email.trim()]
    );
    if (existing) {
      return res.status(409).json({ error: 'A user with that email already exists.' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const result = await db.run(
      `INSERT INTO users (name, email, password, role, team, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        hashed,
        role   || 'Workspace member',
        team   || 'Marketing',
        status || 'Active',
      ]
    );

    const created = await db.get(
      'SELECT id, name, email, role, team, status, created_at FROM users WHERE id = ?',
      [result.lastID]
    );

    res.status(201).json(created);
  } catch (err) {
    console.error('[users] POST / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── PUT /api/users/:id ───────────────────────────────────────── */
router.put('/:id', async (req, res) => {
  try {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { name, email, password, role, team, status } = req.body;

    // If email is changing, check for collision
    if (email && email.trim().toLowerCase() !== user.email.toLowerCase()) {
      const collision = await db.get(
        'SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id != ?',
        [email.trim(), user.id]
      );
      if (collision) return res.status(409).json({ error: 'That email is already taken.' });
    }

    const updatedPassword = password
      ? await bcrypt.hash(password, 10)
      : user.password;

    await db.run(
      `UPDATE users
       SET name = ?, email = ?, password = ?, role = ?, team = ?, status = ?
       WHERE id = ?`,
      [
        (name   || user.name).trim(),
        (email  || user.email).trim().toLowerCase(),
        updatedPassword,
        role   || user.role,
        team   || user.team,
        status || user.status,
        user.id,
      ]
    );

    const updated = await db.get(
      'SELECT id, name, email, role, team, status, created_at FROM users WHERE id = ?',
      [user.id]
    );

    res.json(updated);
  } catch (err) {
    console.error('[users] PUT /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── DELETE /api/users/:id ────────────────────────────────────── */
router.delete('/:id', async (req, res) => {
  try {
    // Prevent deleting yourself
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account.' });
    }

    const user = await db.get('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted.' });
  } catch (err) {
    console.error('[users] DELETE /:id error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
