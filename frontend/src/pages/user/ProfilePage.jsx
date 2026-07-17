import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getProfile, updateProfile, updatePassword } from '../../api.js';

export default function ProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('personal');

  // Personal details form. Role/team are admin-managed (see routes/profile.js
  // on the backend) — this page can only display them, not edit them.
  const [profile, setProfile] = useState({ name: '', role: '', team: '' });
  const [profileMsg, setProfileMsg] = useState({ text: '', isError: false });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState(false);

  // Password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState({ text: '', isError: false });
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    getProfile()
      .then((data) => setProfile({ name: data.name || '', role: data.role || '', team: data.team || '' }))
      .catch(() => {
        setProfileLoadError(true);
        if (user) setProfile({ name: user.name || '', role: user.role || '', team: user.team || '' });
      });
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg({ text: '', isError: false });
    try {
      await updateProfile({ name: profile.name });
      setProfileMsg({ text: 'Profile updated successfully.', isError: false });
    } catch (err) {
      setProfileMsg({
        text: err.response?.data?.error || 'Failed to update profile.',
        isError: true,
      });
    } finally {
      setProfileLoading(false);
      setTimeout(() => setProfileMsg({ text: '', isError: false }), 4000);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      setPwMsg({ text: 'New passwords do not match.', isError: true });
      return;
    }
    if (pwForm.newPassword.length < 6) {
      setPwMsg({ text: 'Password must be at least 6 characters.', isError: true });
      return;
    }
    setPwLoading(true);
    setPwMsg({ text: '', isError: false });
    try {
      await updatePassword(pwForm.currentPassword, pwForm.newPassword);
      setPwMsg({ text: 'Password changed successfully.', isError: false });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwMsg({
        text: err.response?.data?.error || 'Failed to update password.',
        isError: true,
      });
    } finally {
      setPwLoading(false);
      setTimeout(() => setPwMsg({ text: '', isError: false }), 4000);
    }
  };

  const initials = (name) =>
    (name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'IE';

  return (
    <div>
      {/* Header */}
      <div style={s.header}>
        <div style={s.avatarLarge}>{initials(profile.name || user?.name)}</div>
        <div>
          <p style={s.eyebrow}>MY PROFILE</p>
          <h1 style={s.h1}>{profile.name || user?.name || 'My Profile'}</h1>
          <p style={s.subtitle}>{profile.role || user?.role} · {profile.team || user?.team}</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={s.tabs}>
        {[
          { key: 'personal', label: 'Personal details' },
          { key: 'security', label: 'Security' },
          { key: 'activity', label: 'Recent activity' },
        ].map((tab) => (
          <button
            key={tab.key}
            style={{ ...s.tab, ...(activeTab === tab.key ? s.tabActive : {}) }}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab: Personal details */}
      {activeTab === 'personal' && (
        <div style={s.card}>
          <h2 style={s.cardH2}>Personal details</h2>
          <p style={s.cardSubtitle}>Update your name. Role and team are set by your administrator.</p>
          {profileLoadError && (
            <p style={{ ...s.msgText, color: '#ba3737', marginTop: 0 }}>
              Couldn't load your saved profile — showing your last known details.
            </p>
          )}
          <form onSubmit={handleProfileSubmit} style={s.form}>
            <label style={s.label}>
              Full name
              <input
                style={s.input}
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                required
                placeholder="e.g. Rahul Sharma"
              />
            </label>
            <label style={s.label}>
              Role
              <input style={{ ...s.input, ...s.inputReadOnly }} value={profile.role} readOnly title="Set by your administrator" />
            </label>
            <label style={s.label}>
              Team / Department
              <input style={{ ...s.input, ...s.inputReadOnly }} value={profile.team} readOnly title="Set by your administrator" />
            </label>
            {profileMsg.text && (
              <p style={{ ...s.msgText, color: profileMsg.isError ? '#ba3737' : '#277451' }}>
                {profileMsg.text}
              </p>
            )}
            <button type="submit" disabled={profileLoading} style={s.saveBtn}>
              {profileLoading ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </div>
      )}

      {/* Tab: Security */}
      {activeTab === 'security' && (
        <div style={s.card}>
          <h2 style={s.cardH2}>Change password</h2>
          <p style={s.cardSubtitle}>Choose a strong password at least 6 characters long.</p>
          <form onSubmit={handlePasswordSubmit} style={s.form}>
            <label style={s.label}>
              Current password
              <input
                type="password"
                style={s.input}
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                required
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </label>
            <label style={s.label}>
              New password
              <input
                type="password"
                style={s.input}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                required
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </label>
            <label style={s.label}>
              Confirm new password
              <input
                type="password"
                style={s.input}
                value={pwForm.confirm}
                onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
                required
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </label>
            {pwMsg.text && (
              <p style={{ ...s.msgText, color: pwMsg.isError ? '#ba3737' : '#277451' }}>
                {pwMsg.text}
              </p>
            )}
            <button type="submit" disabled={pwLoading} style={s.saveBtn}>
              {pwLoading ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </div>
      )}

      {/* Tab: Recent activity */}
      {activeTab === 'activity' && (
        <div style={s.card}>
          <h2 style={s.cardH2}>Recent activity</h2>
          <p style={s.cardSubtitle}>Your last interactions with the portal.</p>
          <div style={s.activityEmpty}>
            <p style={{ margin: 0, color: '#74808b', fontSize: 13, lineHeight: 1.7 }}>
              Activity history isn't tracked yet. Once it is, your downloads and searches will show up here.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

const s = {
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    marginBottom: 32,
  },
  avatarLarge: {
    width: 64,
    height: 64,
    borderRadius: '50%',
    background: '#f0c363',
    color: '#282b2e',
    display: 'grid',
    placeItems: 'center',
    fontSize: 20,
    fontWeight: 700,
    flexShrink: 0,
  },
  eyebrow: {
    font: "500 10px 'Courier New', monospace",
    letterSpacing: '0.09em',
    color: '#9198a2',
    margin: '0 0 4px',
  },
  h1: { margin: '0 0 4px', fontSize: 26, letterSpacing: -1, fontWeight: 600 },
  subtitle: { margin: 0, fontSize: 13, color: '#74808b' },
  tabs: {
    display: 'flex',
    gap: 4,
    borderBottom: '1px solid #e5e9ed',
    marginBottom: 24,
  },
  tab: {
    border: 'none',
    background: 'none',
    padding: '10px 16px',
    font: "500 13px 'Satoshi', sans-serif",
    color: '#657483',
    cursor: 'pointer',
    borderBottom: '2px solid transparent',
    marginBottom: -1,
    borderRadius: '4px 4px 0 0',
  },
  tabActive: {
    color: '#24303a',
    borderBottom: '2px solid #1b3a62',
    fontWeight: 600,
  },
  card: {
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 12,
    padding: '28px 32px',
    maxWidth: 600,
  },
  cardH2: { fontSize: 18, letterSpacing: -0.5, margin: '0 0 4px' },
  cardSubtitle: { fontSize: 13, color: '#74808b', margin: '0 0 24px' },
  form: { display: 'flex', flexDirection: 'column', gap: 2 },
  label: {
    display: 'grid',
    gap: 7,
    fontSize: 11,
    fontWeight: 600,
    color: '#4c5660',
    marginBottom: 14,
  },
  input: {
    border: '1px solid #e5e9ed',
    borderRadius: 8,
    padding: '10px 12px',
    font: "13px 'Satoshi', sans-serif",
    outline: 0,
    color: '#24303a',
  },
  inputReadOnly: {
    background: '#f7f9fb',
    color: '#74808b',
    cursor: 'not-allowed',
  },
  msgText: { fontSize: 12, margin: '4px 0 8px' },
  saveBtn: {
    alignSelf: 'flex-start',
    background: '#1b3a62',
    color: '#fff',
    border: 0,
    borderRadius: 8,
    padding: '10px 20px',
    font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer',
    marginTop: 4,
  },
  activityEmpty: {
    borderTop: '1px solid #e5e9ed',
    padding: '28px 0 6px',
  },
};
