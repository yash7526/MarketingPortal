/**
 * routes/profile.js
 * Profile endpoints for the currently signed-in user.
 *
 * GET  /api/profile          — get the current user's profile (with any edits)
 * PUT  /api/profile          — update name / role / team
 * PUT  /api/profile/password — change password (requires current password)
 */

const express = require('express');
const bcrypt  = require('bcryptjs');
const db      = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// All profile routes require a valid session
router.use(requireAuth);

/* ── GET /api/profile ─────────────────────────────────────────── */
router.get('/', async (req, res) => {
  try {
    const user = await db.get(
      'SELECT id, name, email, role, team, status FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) return res.status(404).json({ error: 'User not found.' });

    const edits = await db.get(
      'SELECT name FROM profile_edits WHERE user_id = ?',
      [user.id]
    );

    res.json({
      id:     user.id,
      name:   edits?.name || user.name,
      email:  user.email,
      // role/team are admin-managed only (via PUT /api/users/:id) — never
      // taken from the user's own profile edits, to prevent self-escalation.
      role:   user.role,
      team:   user.team,
      status: user.status,
    });
  } catch (err) {
    console.error('[profile] GET / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── PUT /api/profile ─────────────────────────────────────────── */
// Users may only change their own display name here. role/team are
// administrative fields and can only be changed by an admin via
// PUT /api/users/:id — accepting them from the user themselves would
// let anyone grant themselves "Administrator".
router.put('/', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) return res.status(400).json({ error: 'Name is required.' });

    // Upsert profile_edits row using ? positional params
    await db.run(
      `INSERT INTO profile_edits (user_id, name, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET
         name       = excluded.name,
         updated_at = excluded.updated_at`,
      [
        req.user.id,
        name.trim(),
      ]
    );

    res.json({ message: 'Profile saved.' });
  } catch (err) {
    console.error('[profile] PUT / error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── PUT /api/profile/password ────────────────────────────────── */
router.put('/password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }

    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) return res.status(401).json({ error: 'Current password is incorrect.' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.run('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);

    res.json({ message: 'Password updated.' });
  } catch (err) {
    console.error('[profile] PUT /password error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
