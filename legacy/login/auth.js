/**
 * login/auth.js
 * Authentication module for the Inverted Energy Marketing Portal.
 * Calls the Node.js backend API instead of reading from localStorage.
 *
 * Token storage: localStorage key 'inverted-token' (JWT)
 * User cache:    localStorage key 'inverted-user'  (JSON)
 */

const API = 'http://localhost:3001/api';

/* ── Token helpers ────────────────────────────────────────────── */
function getToken()           { return localStorage.getItem('inverted-token'); }
function setToken(token)      { localStorage.setItem('inverted-token', token); }
function clearToken()         { localStorage.removeItem('inverted-token'); localStorage.removeItem('inverted-user'); }

function getUser()            {
  try { return JSON.parse(localStorage.getItem('inverted-user') || 'null'); }
  catch { return null; }
}
function setUser(user)        { localStorage.setItem('inverted-user', JSON.stringify(user)); }

/* ── redirectIfSignedIn — called on the login page ───────────── */
function redirectIfSignedIn() {
  const token = getToken();
  const user  = getUser();
  if (!token || !user) return false;

  // Redirect based on cached role (fast, no network)
  const dest = user.role === 'Administrator'
    ? '../admin-panel/index.html'
    : '../user-panel/index.html';
  location.replace(dest);
  return true;
}

/* ── portalLogin — called by the login form submit handler ───── */
// Returns a Promise so the form handler can await it.
async function portalLogin(email, password) {
  const res = await fetch(`${API}/login`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ email, password }),
  });

  const data = await res.json();

  if (!res.ok) {
    // Propagate the server's error message
    return { error: data.error || 'Login failed. Please try again.' };
  }

  // Persist the JWT and user profile locally
  setToken(data.token);
  setUser(data.user);

  return { redirect: data.redirect, user: data.user };
}

/* ── Kept for backwards-compat with any remaining callers ─────── */
// (admin.js calls getUsers() when building the user list —
//  those calls are replaced in the updated admin.js, but this
//  no-op stub prevents JS errors if any old reference survives.)
function getUsers() { return []; }
