import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirect if already signed in
  useEffect(() => {
    if (user) {
      navigate(user.role === 'Administrator' ? '/admin/dashboard' : '/user/home', { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email.trim().toLowerCase(), password);
      const dest = data.user?.role === 'Administrator' ? '/admin/dashboard' : '/user/home';
      navigate(dest, { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Could not reach the server. Make sure the backend is running.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page-layout">
      {/* Left brand panel — hidden on narrow screens, see index.css */}
      <section className="login-intro-panel" style={styles.intro}>
        <img
          src="../assets/inverted-logo.png"
          alt="Inverted Energy"
          style={styles.logo}
          onError={(e) => { e.target.style.display = 'none'; }}
        />
        <div>
          <p style={styles.eyebrow}>MARKETING RESOURCE PORTAL</p>
          <h1 style={styles.h1}>
            Everything your team needs.<br />
            <em style={styles.em}>All in one place.</em>
          </h1>
          <p style={styles.introCopy}>
            Approved brand assets, campaigns and product resources for your team.
          </p>
        </div>
        <small style={styles.small}>© 2026 Inverted. Internal workspace.</small>
        {/* decorative circle */}
        <div style={styles.orb} />
      </section>

      {/* Right login panel */}
      <section className="login-form-panel" style={styles.panel}>
        <form onSubmit={handleSubmit} style={styles.card}>
          <p style={{ ...styles.eyebrow, color: '#8a98a6', margin: '0 0 8px' }}>WELCOME BACK</p>
          <h2 style={styles.cardH2}>Sign in to your workspace</h2>
          <p style={styles.loginCopy}>
            Use your work email — you'll be routed to the right portal automatically.
          </p>

          <label style={styles.label}>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@inverted.in"
              required
              autoComplete="email"
              style={styles.input}
            />
          </label>

          <label style={styles.label}>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
              style={styles.input}
            />
          </label>

          <p style={styles.formError} role="alert">{error}</p>

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {loading ? 'Signing in…' : <>Sign in <span style={{ float: 'right', fontSize: 17, lineHeight: '12px' }}>→</span></>}
          </button>

          <p style={styles.demoNote}>
            User: user@inverted.in / inverted123 &nbsp;·&nbsp; Admin: admin@inverted.in / admin123
          </p>
        </form>
      </section>
    </main>
  );
}

const styles = {
  intro: {
    background: '#14294a',
    color: '#fff',
    padding: '60px clamp(36px, 8vw, 126px)',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  logo: {
    width: 180,
    height: 'auto',
    background: '#fff',
    borderRadius: 4,
    padding: '6px 9px',
  },
  eyebrow: {
    font: '500 10px "Courier New", monospace',
    letterSpacing: '0.1em',
    color: '#aab5bd',
    margin: '0 0 14px',
  },
  h1: {
    fontSize: 'clamp(34px, 4.1vw, 57px)',
    lineHeight: 1.05,
    letterSpacing: -3,
    margin: 0,
    fontFamily: "'Satoshi', Arial, sans-serif",
  },
  em: {
    fontFamily: 'Georgia, serif',
    fontWeight: 400,
    color: '#d3d9dc',
    fontStyle: 'italic',
  },
  introCopy: {
    maxWidth: 420,
    color: '#c1c9ce',
    lineHeight: 1.7,
    margin: '22px 0 0',
  },
  small: {
    color: '#9aa6ad',
    fontSize: 11,
  },
  orb: {
    width: 530,
    height: 530,
    position: 'absolute',
    right: -220,
    bottom: -230,
    border: '1px solid #ffffff44',
    borderRadius: '50%',
    boxShadow: 'inset 0 0 0 45px #ffffff08',
    pointerEvents: 'none',
  },
  panel: {
    background: '#fafbfc',
    display: 'grid',
    placeItems: 'center',
    padding: 32,
  },
  card: {
    width: 'min(390px, 100%)',
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 17,
    padding: 35,
    boxShadow: '0 16px 45px #17212a0b',
  },
  cardH2: {
    fontSize: 25,
    letterSpacing: -1,
    margin: '0 0 9px',
  },
  loginCopy: {
    fontSize: 13,
    lineHeight: 1.55,
    color: '#74808b',
    margin: '0 0 25px',
  },
  label: {
    display: 'grid',
    gap: 7,
    fontSize: 11,
    fontWeight: 600,
    color: '#4c5660',
    margin: '0 0 15px',
  },
  input: {
    border: '1px solid #e5e9ed',
    outline: 0,
    borderRadius: 8,
    padding: '11px 12px',
    font: "13px 'Satoshi', sans-serif",
    width: '100%',
  },
  formError: {
    minHeight: 16,
    color: '#ba3737',
    fontSize: 11,
    margin: 0,
  },
  submitBtn: {
    width: '100%',
    border: 0,
    borderRadius: 8,
    background: '#1b3a62',
    padding: 12,
    color: '#fff',
    font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer',
    marginTop: 5,
  },
  demoNote: {
    textAlign: 'center',
    color: '#929aa4',
    fontSize: 10,
    margin: '18px 0 0',
  },
};
