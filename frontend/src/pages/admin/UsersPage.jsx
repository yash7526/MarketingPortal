import { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser } from '../../api.js';

const ROLES = ['Workspace member', 'Administrator'];
const STATUSES = ['Active', 'Suspended'];

const emptyUser = { name: '', email: '', team: '', role: 'Workspace member', password: '', status: 'Active' };

const initials = (name) =>
  (name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '??';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser, setEditUser] = useState(null); // null = add, object = edit
  const [form, setForm] = useState(emptyUser);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Listen for topbar search
  useEffect(() => {
    const handler = (e) => setSearch((e.detail || '').toLowerCase().trim());
    document.addEventListener('admin:search', handler);
    return () => document.removeEventListener('admin:search', handler);
  }, []);

  // Listen for the event from AdminLayout "Add user" button
  useEffect(() => {
    const handler = () => openAddModal();
    document.addEventListener('admin:openAddUser', handler);
    return () => document.removeEventListener('admin:openAddUser', handler);
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const openAddModal = () => {
    setEditUser(null);
    setForm(emptyUser);
    setFormError('');
    setShowPw(false);
    setModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditUser(user);
    setForm({
      name: user.name || '',
      email: user.email || '',
      team: user.team || '',
      role: user.role || 'Workspace member',
      password: '',
      status: user.status || 'Active',
    });
    setFormError('');
    setShowPw(false);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');
    try {
      if (editUser) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        const updated = await updateUser(editUser.id, payload);
        setUsers((prev) => prev.map((u) => (u.id === editUser.id ? { ...u, ...updated } : u)));
      } else {
        if (!form.password) { setFormError('Password is required.'); setSubmitting(false); return; }
        const newUser = await createUser(form);
        setUsers((prev) => [...prev, newUser]);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to save user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editUser) return;
    if (!confirm(`Remove ${editUser.name}? This cannot be undone.`)) return;
    try {
      await deleteUser(editUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== editUser.id));
      setModalOpen(false);
    } catch {
      setFormError('Failed to delete user.');
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return !q ||
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.team?.toLowerCase().includes(q);
  });

  return (
    <div>
      {/* Toolbar */}
      <div style={s.toolbar}>
        <div style={s.searchBox}>
          <svg width={15} height={15} fill="none" stroke="#74808b" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
          </svg>
          <input
            style={s.searchInput}
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#74808b' }}>{filtered.length} users</span>
          <button style={s.primaryBtn} onClick={openAddModal}>
            <PlusUserIcon /> <span className="hide-mobile">Add user</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <div style={s.empty}>
          <p style={{ color: '#74808b', fontSize: 13 }}>
            {search ? 'No users match your search.' : 'No users found.'}
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap" style={s.tableWrap}>
          <table className="admin-assets-table" style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>NAME / EMAIL</th>
                <th style={s.th} className="hide-mobile">TEAM</th>
                <th style={s.th}>ROLE</th>
                <th style={s.th}>STATUS</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <tr key={user.id}>
                  <td style={s.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={s.avatar}>{initials(user.name)}</span>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{user.name}</div>
                        <div style={{ fontSize: 11, color: '#74808b' }}>{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={s.td} className="hide-mobile" data-label="Team">{user.team || '—'}</td>
                  <td style={s.td} data-label="Role">
                    <span style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{user.role}</span>
                  </td>
                  <td style={s.td} data-label="Status">
                    <span style={{
                      ...s.badge,
                      ...(user.status === 'Active' ? s.badgeGreen : s.badgeRed),
                    }}>
                      {user.status?.toUpperCase() || 'ACTIVE'}
                    </span>
                  </td>
                  <td style={{ ...s.td, textAlign: 'right' }} data-label="">
                    <button style={s.editBtn} onClick={() => openEditModal(user)}>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit modal */}
      {modalOpen && (
        <div style={s.modalBackdrop} onClick={() => setModalOpen(false)}>
          <div className="admin-modal-card" style={s.modalCard} onClick={(e) => e.stopPropagation()}>
            <button style={s.modalClose} onClick={() => setModalOpen(false)}>×</button>
            <p style={s.eyebrow}>USERS &amp; ACCESS</p>
            <h2 style={s.modalH2}>{editUser ? 'Edit user' : 'Add user'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="two-col-field" style={s.twoCol}>
                <label style={s.label}>
                  Full name
                  <input
                    style={s.input}
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required
                    placeholder="e.g. Rahul Sharma"
                  />
                </label>
                <label style={s.label}>
                  Work email
                  <input
                    type="email"
                    style={s.input}
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    required
                    placeholder="rahul@inverted.in"
                  />
                </label>
                <label style={s.label}>
                  Team / Department
                  <input
                    style={s.input}
                    value={form.team}
                    onChange={(e) => setForm((f) => ({ ...f, team: e.target.value }))}
                    required
                    placeholder="e.g. Marketing"
                  />
                </label>
                <label style={s.label}>
                  Access level
                  <select
                    style={s.input}
                    value={form.role}
                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  >
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </label>
                <label style={s.label}>
                  Password {editUser && <span style={{ color: '#9aa4ae', fontWeight: 400 }}>(leave blank to keep)</span>}
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showPw ? 'text' : 'password'}
                      style={{ ...s.input, paddingRight: 36 }}
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                      placeholder={editUser ? '(unchanged)' : 'Set a password'}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      style={s.pwToggle}
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </label>
                <label style={s.label}>
                  Status
                  <select
                    style={s.input}
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    {STATUSES.map((st) => <option key={st}>{st}</option>)}
                  </select>
                </label>
              </div>

              {formError && (
                <p style={{ color: '#ba3737', fontSize: 11, margin: '0 0 12px' }}>{formError}</p>
              )}

              <div style={s.modalActions}>
                <button type="submit" disabled={submitting} style={{ ...s.primaryBtn, flex: 1, justifyContent: 'center' }}>
                  {submitting ? 'Saving…' : editUser ? 'Save changes' : 'Add user'}
                </button>
                {editUser && (
                  <button type="button" style={s.deleteBtn} onClick={handleDelete}>
                    Remove user
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
      <div style={{ width: 32, height: 32, border: '3px solid #e5e9ed', borderTopColor: '#1b3a62', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
    </div>
  );
}

function PlusUserIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 11v6M19 14h6" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx={12} cy={12} r={3} />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22" />
    </svg>
  );
}

const s = {
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginBottom: 20,
    gap: 12,
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 8,
    padding: '8px 12px',
    flex: 1,
    maxWidth: 320,
  },
  searchInput: {
    border: 0,
    outline: 0,
    font: "13px 'Satoshi', sans-serif",
    color: '#24303a',
    flex: 1,
    background: 'transparent',
  },
  primaryBtn: {
    background: '#1b3a62',
    color: '#fff',
    border: 0,
    borderRadius: 8,
    padding: '10px 16px',
    font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer',
    display: 'inline-flex',
    gap: 7,
    alignItems: 'center',
  },
  tableWrap: {
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 12,
    overflowX: 'auto',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    background: '#fafbfd',
    color: '#85919d',
    fontSize: 10,
    letterSpacing: '0.07em',
    padding: '12px 16px',
    borderBottom: '1px solid #e5e9ed',
    fontWeight: 600,
  },
  td: {
    padding: '14px 16px',
    borderTop: '1px solid #e5e9ed',
    fontSize: 12,
    verticalAlign: 'middle',
  },
  avatar: {
    display: 'inline-grid',
    placeItems: 'center',
    width: 32,
    height: 32,
    borderRadius: '50%',
    background: '#eaf0f7',
    color: '#1b3a62',
    font: "700 11px 'Satoshi', sans-serif",
    flexShrink: 0,
  },
  badge: {
    borderRadius: 999,
    padding: '4px 9px',
    fontSize: 10,
    fontWeight: 700,
    background: '#fff8e6',
    color: '#9b6b0e',
    whiteSpace: 'nowrap',
  },
  badgeGreen: { background: '#e6f3ec', color: '#26704d' },
  badgeRed:   { background: '#fdf0f0', color: '#ba3737' },
  editBtn: {
    border: '1px solid #e5e9ed',
    background: '#fff',
    borderRadius: 6,
    padding: '5px 12px',
    fontSize: 11,
    color: '#1b3a62',
    cursor: 'pointer',
    fontFamily: "'Satoshi', sans-serif",
  },
  empty: {
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 12,
    padding: '60px 20px',
    textAlign: 'center',
  },
  eyebrow: {
    font: "600 10px 'Courier New', monospace",
    letterSpacing: '0.1em',
    color: '#8a98a6',
    margin: '0 0 6px',
  },
  modalBackdrop: {
    position: 'fixed',
    inset: 0,
    background: '#16223088',
    zIndex: 4,
    display: 'grid',
    placeItems: 'center',
  },
  modalCard: {
    width: 'min(640px, 94vw)',
    background: '#fff',
    borderRadius: 16,
    padding: 32,
    position: 'relative',
    boxShadow: '0 24px 60px #101d2b33',
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalClose: {
    position: 'absolute',
    right: 16,
    top: 14,
    border: 0,
    background: 'none',
    fontSize: 24,
    color: '#6f7c88',
    cursor: 'pointer',
    lineHeight: 1,
  },
  modalH2: { fontSize: 22, letterSpacing: -0.7, margin: '0 0 22px' },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    columnGap: 18,
  },
  label: {
    display: 'grid',
    gap: 7,
    fontSize: 11,
    fontWeight: 600,
    color: '#4c5660',
    marginBottom: 15,
  },
  input: {
    border: '1px solid #e5e9ed',
    borderRadius: 8,
    padding: '10px 12px',
    font: "13px 'Satoshi', sans-serif",
    outline: 0,
    width: '100%',
    color: '#24303a',
  },
  pwToggle: {
    position: 'absolute',
    right: 10,
    background: 'none',
    border: 0,
    cursor: 'pointer',
    color: '#74808b',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
  },
  modalActions: {
    display: 'flex',
    gap: 10,
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 18,
    borderTop: '1px solid #e5e9ed',
  },
  deleteBtn: {
    border: '1px solid #e5e9ed',
    background: '#fff',
    borderRadius: 6,
    padding: '10px 16px',
    fontSize: 12,
    color: '#ba3737',
    cursor: 'pointer',
    fontFamily: "'Satoshi', sans-serif",
  },
};
