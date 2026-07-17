/**
 * routes/auth.js
 *
 * POST /api/login   — validate credentials, return JWT + user info
 * POST /api/logout  — client-side only (invalidate hint), returns 200
 * GET  /api/me      — return the current user's data from the token
 */

const express = require('express');
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const db      = require('../db');
const { requireAuth, SECRET } = require('../middleware/auth');

const router = express.Router();

// Limit brute-force login attempts: 10 tries per IP per 15 minutes.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in a few minutes.' },
});

/* ── POST /api/login ──────────────────────────────────────────── */
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await db.get(
      'SELECT * FROM users WHERE email = ? COLLATE NOCASE',
      [email.trim()]
    );

    if (!user) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    if (user.status === 'Suspended') {
      return res.status(403).json({ error: 'Your account has been suspended. Please contact your administrator.' });
    }

    const passwordOk = await bcrypt.compare(password, user.password);
    if (!passwordOk) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    // Sign a JWT valid for 8 hours
    const payload = {
      id:    user.id,
      name:  user.name,
      email: user.email,
      role:  user.role,
      team:  user.team,
    };

    const token = jwt.sign(payload, SECRET, { expiresIn: '8h' });

    const isAdmin  = user.role === 'Administrator';
    const redirect = isAdmin ? '../admin-panel/index.html' : '../user-panel/index.html';

    return res.json({
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
        team:  user.team,
      },
      redirect,
    });
  } catch (err) {
    console.error('[auth] POST /login error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

/* ── POST /api/logout ─────────────────────────────────────────── */
// JWTs are stateless; the real invalidation happens client-side by
// deleting the token from storage. This endpoint exists as a clean
// hook for future server-side session revocation.
router.post('/logout', requireAuth, (req, res) => {
  res.json({ message: 'Signed out successfully.' });
});

/* ── GET /api/me ──────────────────────────────────────────────── */
router.get('/me', requireAuth, async (req, res) => {
  try {
    // Fetch fresh data from DB in case the admin updated the user
    const user = await db.get(
      'SELECT id, name, email, role, team, status FROM users WHERE id = ?',
      [req.user.id]
    );

    if (!user) return res.status(404).json({ error: 'User not found.' });

    // Merge any self-service profile edits (display name only — role/team
    // are admin-managed, see routes/profile.js)
    const edits = await db.get(
      'SELECT name FROM profile_edits WHERE user_id = ?',
      [user.id]
    );

    return res.json({
      id:     user.id,
      name:   edits?.name  || user.name,
      email:  user.email,
      role:   user.role,
      team:   user.team,
      status: user.status,
    });
  } catch (err) {
    console.error('[auth] GET /me error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
