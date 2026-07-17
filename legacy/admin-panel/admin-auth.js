/**
 * admin-panel/admin-auth.js
 * Session guard for the admin panel.
 * Reads the JWT stored by login/auth.js and checks the cached user role.
 * Redirects to the login page if no valid admin session exists.
 */

(() => {
  const API        = 'http://localhost:3001/api';
  const TOKEN_KEY  = 'inverted-token';
  const USER_KEY   = 'inverted-user';

  const getToken = () => localStorage.getItem(TOKEN_KEY);
  const getUser  = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } };

  // Pages that don't need a session
  const path          = location.pathname.toLowerCase();
  const isPublicPage  = path.endsWith('/login/index.html') || path.endsWith('/login/');

  const token = getToken();
  const user  = getUser();

  if (!isPublicPage) {
    if (!token || !user || user.role !== 'Administrator') {
      location.replace('../login/index.html');
    }
  }

  window.adminAuth = {
    signedIn: () => Boolean(getToken()) && getUser()?.role === 'Administrator',

    signOut: async () => {
      const token = getToken();
      try {
        if (token) {
          await fetch(`${API}/logout`, {
            method:  'POST',
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      } catch (_) { /* ignore network errors on logout */ }

      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      location.replace('../login/index.html');
    },

    /** Convenience: get the Authorization header value */
    authHeader: () => ({ Authorization: `Bearer ${getToken()}` }),

    /** The current user object from local cache */
    user: () => getUser(),
  };
})();
