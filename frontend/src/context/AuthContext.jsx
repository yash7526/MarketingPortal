import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { login as apiLogin, logout as apiLogout, getMe } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('inverted-token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('inverted-user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  // A 401 anywhere in the app clears localStorage (see api.js) and fires
  // this event — sync the in-memory session too so protected routes redirect.
  useEffect(() => {
    window.addEventListener('auth:unauthorized', clearSession);
    return () => window.removeEventListener('auth:unauthorized', clearSession);
  }, [clearSession]);

  // Revalidate the cached session against the server once on load, in case
  // the token has expired or an admin changed this user's role/team/status
  // since it was cached in localStorage.
  useEffect(() => {
    if (!token) return;
    getMe()
      .then((fresh) => {
        setUser(fresh);
        localStorage.setItem('inverted-user', JSON.stringify(fresh));
      })
      .catch(() => { /* a 401 here is already handled by the interceptor above */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    localStorage.setItem('inverted-token', data.token);
    localStorage.setItem('inverted-user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try { await apiLogout(); } catch (_) { /* ignore */ }
    localStorage.removeItem('inverted-token');
    localStorage.removeItem('inverted-user');
    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
