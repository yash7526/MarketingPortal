/**
 * user-panel/auth.js
 * Session guard for the user panel.
 * Reads the JWT stored by login/auth.js and redirects to login if missing.
 */

(() => {
  const API       = 'http://localhost:3001/api';
  const TOKEN_KEY = 'inverted-token';
  const USER_KEY  = 'inverted-user';

  const getToken = () => localStorage.getItem(TOKEN_KEY);
  const getUser  = () => { try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; } };

  // Pages that don't need a session
  const path         = location.pathname.toLowerCase();
  const isPublicPage = path.endsWith('/login/index.html')       ||
                       path.endsWith('/login/')                  ||
                       path.endsWith('/user-panel/login.html');

  if (!isPublicPage && !getToken()) {
    location.replace('../login/index.html');
  }

  window.invertedAuth = {
    isSignedIn: () => Boolean(getToken()),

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

    user: () => getUser(),

    /** Convenience: Authorization header object */
    authHeader: () => ({ Authorization: `Bearer ${getToken()}` }),
  };

  // Intercept any .logout click globally
  document.addEventListener('click', event => {
    if (!event.target.closest('.logout')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.invertedAuth.signOut();
  }, true);
})();
