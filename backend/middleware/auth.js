/**
 * middleware/auth.js
 * JWT verification middleware.
 *
 * Usage:
 *   requireAuth          — any signed-in user
 *   requireAdmin         — Administrator role only
 */

const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'inverted-portal-secret-change-in-production';

/**
 * Verify JWT from the Authorization header (Bearer <token>).
 * Attaches the decoded payload to req.user on success.
 */
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authenticated. Please sign in.' });
  }

  const token = header.slice(7);
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError'
      ? 'Session expired. Please sign in again.'
      : 'Invalid session token.';
    return res.status(401).json({ error: message });
  }
};

/**
 * Must come after requireAuth.
 * Rejects requests from non-Administrator users.
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'Administrator') {
    return res.status(403).json({ error: 'Administrator access required.' });
  }
  next();
};

module.exports = { requireAuth, requireAdmin, SECRET };
