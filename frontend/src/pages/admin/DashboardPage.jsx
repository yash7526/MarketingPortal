import { useState, useEffect } from 'react';
import { getAssets, getUsers, deleteAsset } from '../../api.js';

export default function DashboardPage() {
  const [assets, setAssets] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setError('');
    try {
      const [a, u] = await Promise.all([getAssets(), getUsers()]);
      setAssets(Array.isArray(a) ? a : []);
      setUsers(Array.isArray(u) ? u : []);
    } catch {
      setError('Could not load dashboard data. Check that the backend is running and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleRemoveAsset = async (id) => {
    if (!confirm('Remove this asset? This cannot be undone.')) return;
    try {
      await deleteAsset(id);
      setAssets((prev) => prev.filter((a) => a.id !== id));
    } catch {
      alert('Failed to remove asset.');
    }
  };

  const activeUsers = users.filter((u) => u.status === 'Active').length;
  const uploadedAssets = assets.filter((a) => a.filename);
  const categoryCount = new Set(assets.map((a) => a.category).filter(Boolean)).size;

  if (loading) return <LoadingState />;

  return (
    <div>
      {error && (
        <div style={s.errorBanner}>
          <span>{error}</span>
          <button style={s.retryBtn} onClick={fetchData}>Retry</button>
        </div>
      )}

      {/* Stat cards */}
      <section className="dash-stats-row" style={s.statsRow}>
        <StatCard label="TOTAL ASSETS"  value={assets.length} note="In catalogue" />
        <StatCard label="ACTIVE USERS"  value={activeUsers}   note="Across teams" />
        <StatCard label="CATEGORIES"    value={categoryCount} note="In use" />
      </section>

      {/* Recently published */}
      <div style={s.card}>
        <h2 style={s.cardH2}>Recently published</h2>
        <p style={s.cardSub}>Assets added to the catalogue by administrators.</p>
        <div style={s.listWrap}>
          {uploadedAssets.length === 0 ? (
            <AdminRow
              icon={<FolderIcon />}
              title="No assets uploaded yet"
              copy='Click "Add asset" above to publish your first asset.'
            />
          ) : (
            uploadedAssets.slice(0, 5).map((asset) => (
              <AdminRow
                key={asset.id}
                icon={<FileIcon />}
                title={asset.title}
                copy={`${asset.category}${asset.filename ? ' · ' + asset.filename : ''}`}
                action={
                  <button
                    style={s.removeBtn}
                    onClick={() => handleRemoveAsset(asset.id)}
                  >
                    Remove
                  </button>
                }
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, note }) {
  return (
    <article style={s.statCard}>
      <p style={s.statLabel}>{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <strong style={s.statValue}>{value}</strong>
        <span style={s.statNote}>{note}</span>
      </div>
    </article>
  );
}

function AdminRow({ icon, title, copy, action }) {
  return (
    <div style={s.row}>
      <div style={s.rowIcon}>{icon}</div>
      <div style={s.rowCopy}>
        <h3 style={s.rowTitle}>{title}</h3>
        <p style={s.rowSub}>{copy}</p>
      </div>
      {action && <div style={{ flexShrink: 0 }}>{action}</div>}
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
      <div style={{
        width: 32, height: 32,
        border: '3px solid #e5e9ed',
        borderTopColor: '#1b3a62',
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
      }} />
    </div>
  );
}

// SVG icons
const FileIcon = () => (
  <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
  </svg>
);
const FolderIcon = () => (
  <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

const s = {
  errorBanner: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    background: '#fdecec', border: '1px solid #f3c6c6', color: '#8a2f2f',
    borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 13,
  },
  retryBtn: {
    border: '1px solid #f3c6c6', background: '#fff', color: '#8a2f2f',
    borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer', flexShrink: 0,
  },
  statsRow: {
    display: 'grid',
    gap: 15,
    marginBottom: 28,
  },
  statCard: {
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 12,
    padding: 20,
  },
  statLabel: {
    fontSize: 11,
    color: '#74808b',
    margin: '0 0 12px',
    letterSpacing: '0.05em',
    fontWeight: 600,
  },
  statValue: { fontSize: 30, letterSpacing: -1, fontWeight: 700 },
  statNote: { fontSize: 10, color: '#277451', fontWeight: 600 },
  card: {
    background: '#fff',
    border: '1px solid #e5e9ed',
    borderRadius: 12,
    padding: 24,
  },
  cardH2: { fontSize: 16, letterSpacing: -0.4, margin: '0 0 5px' },
  cardSub: { fontSize: 12, color: '#74808b', margin: '0 0 17px' },
  listWrap: { borderTop: '1px solid #e5e9ed' },
  row: {
    display: 'flex',
    gap: 12,
    alignItems: 'center',
    borderBottom: '1px solid #e5e9ed',
    padding: '14px 0',
  },
  rowIcon: {
    display: 'grid',
    placeItems: 'center',
    width: 36,
    height: 36,
    borderRadius: 8,
    background: '#eaf0f7',
    color: '#1b3a62',
    flexShrink: 0,
  },
  rowCopy: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 12, margin: '0 0 4px', fontWeight: 600 },
  rowSub: { fontSize: 11, color: '#74808b', margin: 0 },
  removeBtn: {
    border: '1px solid #e5e9ed',
    background: '#fff',
    borderRadius: 6,
    padding: '5px 10px',
    fontSize: 11,
    color: '#ba3737',
    cursor: 'pointer',
    fontFamily: "'Satoshi', sans-serif",
  },
};
