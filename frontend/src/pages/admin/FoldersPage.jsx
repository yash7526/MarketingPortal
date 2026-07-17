import { useState, useEffect } from 'react';
import { getFolders, createFolder, updateFolder, deleteFolder } from '../../api.js';
import { CATEGORIES } from '../../constants.js';

export default function FoldersPage() {
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const fetchFolders = async () => {
    setLoading(true); setError('');
    try {
      const data = await getFolders();
      setFolders(Array.isArray(data) ? data : []);
    } catch {
      setError('Could not load folders. Check that the backend is running and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFolders(); }, []);

  /* ── Listen for topbar search ───────────────────────────── */
  useEffect(() => {
    const handler = (e) => setQuery((e.detail || '').toLowerCase().trim());
    document.addEventListener('admin:search', handler);
    return () => document.removeEventListener('admin:search', handler);
  }, []);

  const visibleCategories = CATEGORIES.map((category) => ({
    category,
    folders: folders
      .filter((f) => f.category === category)
      .filter((f) => !query || f.name.toLowerCase().includes(query)),
  })).filter(({ folders: list }) => !query || list.length > 0); // hide empty sections only while searching

  if (loading) return <Spinner />;

  return (
    <div>
      <div style={s.header}>
        <p style={s.eyebrow}>ASSET CATALOGUE</p>
        <h1 style={s.h1}>Folders</h1>
        <p style={s.sub}>
          Folders group assets inside a category — for an event, a campaign, or anything else worth keeping together.
          Deleting a folder never deletes its files; they're just unfiled back into the category.
        </p>
      </div>

      {error && (
        <div style={s.errorBanner}>
          <span>{error}</span>
          <button style={s.retryBtn} onClick={fetchFolders}>Retry</button>
        </div>
      )}

      {!error && visibleCategories.length === 0 && (
        <div style={s.empty}><p style={{ color: '#74808b', fontSize: 13 }}>No folders match your search.</p></div>
      )}

      <div style={s.sections}>
        {visibleCategories.map(({ category, folders: list }) => (
          <CategorySection
            key={category}
            category={category}
            folders={list}
            onChanged={fetchFolders}
          />
        ))}
      </div>
    </div>
  );
}

function CategorySection({ category, folders, onChanged }) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const startAdd = () => { setAdding(true); setNewName(''); setCreateError(''); };
  const cancelAdd = () => { setAdding(false); setCreateError(''); };

  const submitAdd = async () => {
    if (!newName.trim()) return;
    setCreating(true); setCreateError('');
    try {
      await createFolder(newName.trim(), category);
      setAdding(false);
      onChanged();
    } catch (err) {
      setCreateError(err.response?.data?.error || 'Failed to create folder.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section style={s.card}>
      <div style={s.cardHead}>
        <h2 style={s.cardH2}>{category}</h2>
        <span style={s.countBadge}>{folders.length} folder{folders.length !== 1 ? 's' : ''}</span>
      </div>

      {folders.length === 0 && !adding && (
        <p style={s.emptyCat}>No folders yet in this category.</p>
      )}

      <div style={s.list}>
        {folders.map((folder) => (
          <FolderRow key={folder.id} folder={folder} onChanged={onChanged} />
        ))}
      </div>

      {adding ? (
        <div style={s.addRow}>
          <input
            style={s.addInput}
            placeholder="e.g. Dealer Summit 2026"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitAdd(); } if (e.key === 'Escape') cancelAdd(); }}
            autoFocus
          />
          <button style={s.smallBtn} onClick={submitAdd} disabled={creating || !newName.trim()}>
            {creating ? '…' : 'Create'}
          </button>
          <button style={s.smallGhostBtn} onClick={cancelAdd}>Cancel</button>
        </div>
      ) : (
        <button style={s.addLink} onClick={startAdd}><PlusIcon /> New folder</button>
      )}
      {createError && <p style={{ color: '#ba3737', fontSize: 11, margin: '6px 0 0' }}>{createError}</p>}
    </section>
  );
}

function FolderRow({ folder, onChanged }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(folder.name);
  const [saving, setSaving] = useState(false);
  const [rowError, setRowError] = useState('');

  const startEdit = () => { setEditing(true); setName(folder.name); setRowError(''); };
  const cancelEdit = () => { setEditing(false); setRowError(''); };

  const saveEdit = async () => {
    if (!name.trim() || name.trim() === folder.name) { setEditing(false); return; }
    setSaving(true); setRowError('');
    try {
      await updateFolder(folder.id, name.trim());
      setEditing(false);
      onChanged();
    } catch (err) {
      setRowError(err.response?.data?.error || 'Failed to rename folder.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const warning = folder.asset_count > 0
      ? `Delete "${folder.name}"? It contains ${folder.asset_count} asset${folder.asset_count === 1 ? '' : 's'} — they won't be deleted, just moved back to ${folder.category} directly.`
      : `Delete the empty folder "${folder.name}"?`;
    if (!confirm(warning)) return;
    try {
      await deleteFolder(folder.id);
      onChanged();
    } catch {
      alert('Failed to delete folder.');
    }
  };

  if (editing) {
    return (
      <div style={s.row}>
        <FolderIcon />
        <input
          style={s.editInput}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); saveEdit(); } if (e.key === 'Escape') cancelEdit(); }}
          autoFocus
        />
        <button style={s.smallBtn} onClick={saveEdit} disabled={saving}>{saving ? '…' : 'Save'}</button>
        <button style={s.smallGhostBtn} onClick={cancelEdit}>Cancel</button>
        {rowError && <p style={{ color: '#ba3737', fontSize: 11, margin: 0, flexBasis: '100%' }}>{rowError}</p>}
      </div>
    );
  }

  return (
    <div style={s.row}>
      <FolderIcon />
      <span style={s.rowName}>{folder.name}</span>
      <span style={s.assetCountTag}>{folder.asset_count} asset{folder.asset_count === 1 ? '' : 's'}</span>
      <div style={s.rowActions}>
        <button style={s.rowBtn} onClick={startEdit}>Rename</button>
        <button style={s.rowBtnDanger} onClick={handleDelete}>Delete</button>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
      <div style={{ width: 30, height: 30, border: '3px solid #e5e9ed', borderTopColor: '#1b3a62', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
    </div>
  );
}
function PlusIcon() {
  return <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
}
function FolderIcon() {
  return (
    <svg width={16} height={16} fill="none" stroke="#f3bb41" strokeWidth={1.8} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

const s = {
  header: { marginBottom: 24, maxWidth: 680 },
  eyebrow: { font: "600 9.5px 'Courier New', monospace", letterSpacing: '0.1em', color: '#9198a2', margin: '0 0 4px', textTransform: 'uppercase' },
  h1: { fontSize: 22, letterSpacing: -0.7, margin: '0 0 8px', fontWeight: 600 },
  sub: { fontSize: 12.5, color: '#74808b', margin: 0, lineHeight: 1.6 },
  errorBanner: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
    background: '#fdecec', border: '1px solid #f3c6c6', color: '#8a2f2f',
    borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 13,
  },
  retryBtn: {
    border: '1px solid #f3c6c6', background: '#fff', color: '#8a2f2f',
    borderRadius: 6, padding: '5px 12px', fontSize: 12, cursor: 'pointer', flexShrink: 0,
  },
  empty: { background: '#fff', border: '1px solid #e5e9ed', borderRadius: 12, padding: '40px 20px', textAlign: 'center' },
  sections: { display: 'flex', flexDirection: 'column', gap: 14 },
  card: { background: '#fff', border: '1px solid #e5e9ed', borderRadius: 12, padding: '18px 20px' },
  cardHead: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 4 },
  cardH2: { fontSize: 14, fontWeight: 600, margin: 0, letterSpacing: -0.2 },
  countBadge: { fontSize: 11, color: '#9198a2' },
  emptyCat: { fontSize: 12, color: '#9aa4ae', margin: '10px 0' },
  list: { display: 'flex', flexDirection: 'column' },
  row: {
    display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
    padding: '10px 0', borderTop: '1px solid #f0f2f5',
  },
  rowName: { fontSize: 13, fontWeight: 500, color: '#24303a', flex: 1, minWidth: 100 },
  assetCountTag: {
    background: '#f1f4f7', color: '#61707e', borderRadius: 999,
    padding: '3px 9px', fontSize: 10.5, fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap',
  },
  rowActions: { display: 'flex', gap: 6, flexShrink: 0 },
  rowBtn: {
    border: '1px solid #d0dae8', background: '#f5f7fa', borderRadius: 6,
    padding: '5px 10px', fontSize: 11, color: '#1b3a62', cursor: 'pointer', fontFamily: "'Satoshi', sans-serif",
  },
  rowBtnDanger: {
    border: '1px solid #f0d0d0', background: '#fff9f9', borderRadius: 6,
    padding: '5px 10px', fontSize: 11, color: '#ba3737', cursor: 'pointer', fontFamily: "'Satoshi', sans-serif",
  },
  editInput: {
    border: '1px solid #e5e9ed', borderRadius: 6, padding: '6px 9px',
    font: "13px 'Satoshi', sans-serif", outline: 0, flex: 1, minWidth: 140, color: '#24303a',
  },
  addRow: { display: 'flex', gap: 8, alignItems: 'center', marginTop: 12 },
  addInput: {
    border: '1px solid #e5e9ed', borderRadius: 6, padding: '7px 10px',
    font: "12.5px 'Satoshi', sans-serif", outline: 0, flex: 1, color: '#24303a',
  },
  addLink: {
    border: 0, background: 'none', color: '#1b3a62', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontSize: 12.5, fontWeight: 600, padding: 0, marginTop: 12, fontFamily: "'Satoshi', sans-serif",
  },
  smallBtn: {
    background: '#1b3a62', color: '#fff', border: 0, borderRadius: 6,
    padding: '0 12px', height: 30, font: "600 12px 'Satoshi', sans-serif", cursor: 'pointer', whiteSpace: 'nowrap',
  },
  smallGhostBtn: {
    background: '#fff', color: '#657483', border: '1px solid #e5e9ed', borderRadius: 6,
    padding: '0 10px', height: 30, font: "12px 'Satoshi', sans-serif", cursor: 'pointer', whiteSpace: 'nowrap',
  },
};
