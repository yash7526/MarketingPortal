import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getAssets, createAsset, updateAsset, deleteAsset, getFolders, createFolder, createAssetsBulk } from '../../api.js';
import { CATEGORIES } from '../../constants.js';

const titleFromFilename = (name) => name.replace(/\.[^/.]+$/, '');

export default function AssetsPage() {
  const [allAssets, setAllAssets] = useState([]);
  const [search, setSearch]       = useState('');
  const [folderMap, setFolderMap] = useState({});
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm]           = useState({ title: '', category: 'Videos', keywords: '', folder_id: '' });
  const [file, setFile]           = useState(null);
  const [dragOver, setDragOver]   = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [formError, setFormError] = useState('');
  const fileRef = useRef(null);

  /* ── Edit state ─────────────────────────────────────────────── */
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editAsset, setEditAsset]         = useState(null);
  const [editForm, setEditForm]           = useState({ title: '', category: 'Videos', keywords: '', folder_id: '' });
  const [editFile, setEditFile]           = useState(null);
  const [editDragOver, setEditDragOver]   = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editUploadProgress, setEditUploadProgress] = useState(null);
  const [editFormError, setEditFormError] = useState('');
  const editFileRef = useRef(null);

  /* ── Bulk upload state ─────────────────────────────────────── */
  const [bulkOpen, setBulkOpen]           = useState(false);
  const [bulkCategory, setBulkCategory]   = useState('Videos');
  const [bulkFolderId, setBulkFolderId]   = useState('');
  const [bulkFiles, setBulkFiles]         = useState([]); // [{ id, file, title, keywords }]
  const [bulkDragOver, setBulkDragOver]   = useState(false);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkUploadProgress, setBulkUploadProgress] = useState(null);
  const [bulkError, setBulkError]         = useState('');
  const bulkFileRef = useRef(null);

  /* ── Search (own input in the toolbar below, not the topbar's) ── */
  const q = search.toLowerCase().trim();
  const filtered = q
    ? allAssets.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.category || '').toLowerCase().includes(q) ||
          (a.keywords || '').toLowerCase().includes(q) ||
          (a.filename || '').toLowerCase().includes(q)
      )
    : allAssets;

  /* ── Listen for topbar "Add asset" button ───────────────── */
  useEffect(() => {
    const handler = () => setModalOpen(true);
    document.addEventListener('admin:openAddAsset', handler);
    return () => document.removeEventListener('admin:openAddAsset', handler);
  }, []);

  /* ── Auto-open if we were navigated here from the Dashboard's
     "Add asset" button (that page has no modal of its own) ─── */
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (location.state?.openAdd) {
      setModalOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const [data, folders] = await Promise.all([getAssets(), getFolders()]);
      const list = Array.isArray(data) ? data : [];
      setAllAssets(list);
      const map = {};
      (Array.isArray(folders) ? folders : []).forEach((f) => { map[f.id] = f.name; });
      setFolderMap(map);
    } catch {
      setAllAssets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAssets(); }, []);

  // Refresh just the folder lookup (e.g. after creating a folder inline
  // while adding/editing an asset), without disturbing the asset list/loading state.
  const refreshFolderMap = async () => {
    try {
      const folders = await getFolders();
      const map = {};
      (Array.isArray(folders) ? folders : []).forEach((f) => { map[f.id] = f.name; });
      setFolderMap(map);
    } catch { /* non-critical — table just falls back to showing "—" */ }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this asset permanently?')) return;
    try {
      await deleteAsset(id);
      setAllAssets((prev) => prev.filter((a) => a.id !== id));
    } catch { alert('Failed to remove asset.'); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setFormError(''); setUploadProgress(file ? 0 : null);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('keywords', form.keywords);
      if (form.folder_id) fd.append('folder_id', form.folder_id);
      if (file) fd.append('file', file);
      const newAsset = await createAsset(fd, (evt) => {
        if (evt.total) setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
      });
      setAllAssets((prev) => [newAsset, ...prev]);
      setModalOpen(false);
      setForm({ title: '', category: 'Videos', keywords: '', folder_id: '' });
      setFile(null);
      refreshFolderMap();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to publish asset.');
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const openEditModal = (asset) => {
    setEditAsset(asset);
    setEditForm({ title: asset.title, category: asset.category, keywords: asset.keywords || '', folder_id: asset.folder_id ? String(asset.folder_id) : '' });
    setEditFile(null);
    setEditFormError('');
    setEditModalOpen(true);
  };

  const closeEditModal = () => {
    setEditModalOpen(false);
    setEditAsset(null);
    setEditFile(null);
    setEditFormError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setEditSubmitting(true); setEditFormError(''); setEditUploadProgress(editFile ? 0 : null);
    try {
      const fd = new FormData();
      fd.append('title', editForm.title);
      fd.append('category', editForm.category);
      fd.append('keywords', editForm.keywords);
      fd.append('folder_id', editForm.folder_id || ''); // explicit — lets clearing the folder go through
      if (editFile) fd.append('file', editFile);
      const updated = await updateAsset(editAsset.id, fd, (evt) => {
        if (evt.total) setEditUploadProgress(Math.round((evt.loaded / evt.total) * 100));
      });
      setAllAssets((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      closeEditModal();
      refreshFolderMap();
    } catch (err) {
      setEditFormError(err.response?.data?.error || 'Failed to update asset.');
    } finally {
      setEditSubmitting(false);
      setEditUploadProgress(null);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const closeModal = () => {
    setModalOpen(false);
    setForm({ title: '', category: 'Videos', keywords: '', folder_id: '' });
    setFile(null); setFormError('');
  };

  /* ── Bulk upload handlers ──────────────────────────────────── */
  const addBulkFiles = (fileList) => {
    const items = Array.from(fileList).map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
      file,
      title: titleFromFilename(file.name),
      keywords: '',
    }));
    setBulkFiles((prev) => [...prev, ...items]);
  };

  const openBulkModal = () => {
    setBulkCategory('Videos');
    setBulkFolderId('');
    setBulkFiles([]);
    setBulkError('');
    setBulkOpen(true);
  };

  const closeBulkModal = () => {
    setBulkOpen(false);
    setBulkFiles([]);
    setBulkError('');
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (bulkFiles.length === 0) { setBulkError('Add at least one file.'); return; }
    setBulkSubmitting(true); setBulkError(''); setBulkUploadProgress(0);
    try {
      const fd = new FormData();
      fd.append('category', bulkCategory);
      if (bulkFolderId) fd.append('folder_id', bulkFolderId);
      fd.append('meta', JSON.stringify(bulkFiles.map(({ title, keywords }) => ({ title, keywords }))));
      bulkFiles.forEach(({ file }) => fd.append('files', file));
      const createdAssets = await createAssetsBulk(fd, (evt) => {
        if (evt.total) setBulkUploadProgress(Math.round((evt.loaded / evt.total) * 100));
      });
      setAllAssets((prev) => [...createdAssets, ...prev]);
      closeBulkModal();
      refreshFolderMap();
    } catch (err) {
      setBulkError(err.response?.data?.error || 'Failed to publish assets.');
    } finally {
      setBulkSubmitting(false);
      setBulkUploadProgress(null);
    }
  };

  return (
    <div>
      {/* Header row */}
      <div style={s.toolbar}>
        <div>
          <p style={s.eyebrow}>ASSET CATALOGUE</p>
          <h1 style={s.h1}>
            {filtered.length} asset{filtered.length !== 1 ? 's' : ''}
            {filtered.length !== allAssets.length && (
              <span style={{ fontSize: 13, color: '#9198a2', fontWeight: 400, marginLeft: 8 }}>
                of {allAssets.length}
              </span>
            )}
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button style={s.secondaryBtn} onClick={openBulkModal}>
            <StackIcon /> <span className="hide-mobile">Bulk upload</span>
          </button>
          <button style={s.primaryBtn} onClick={() => setModalOpen(true)}>
            <PlusIcon /> <span className="hide-mobile">Add asset</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div style={s.searchBox}>
        <SearchIcon />
        <input
          style={s.searchInput}
          placeholder="Search by title, category, keywords, or filename…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button style={s.searchClearBtn} onClick={() => setSearch('')} aria-label="Clear search">×</button>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <Spinner />
      ) : allAssets.length === 0 ? (
        <div style={s.empty}>
          <p style={{ color: '#74808b', fontSize: 13 }}>No assets yet. Click "Add asset" to publish your first one.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={s.empty}>
          <p style={{ color: '#74808b', fontSize: 13 }}>No assets match your search.</p>
        </div>
      ) : (
        <div className="admin-table-wrap" style={s.tableWrap}>
          <table className="admin-assets-table" style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>TITLE</th>
                <th style={s.th}>CATEGORY</th>
                <th style={s.th}>FOLDER</th>
                <th style={s.th} className="hide-mobile">KEYWORDS</th>
                <th style={s.th} className="hide-mobile">FILE</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((asset) => (
                <tr key={asset.id}>
                  <td style={s.td} data-label="Title"><strong style={{ fontSize: 13 }}>{asset.title}</strong></td>
                  <td style={s.td} data-label="Category"><span style={s.catTag}>{asset.category}</span></td>
                  <td style={s.td} data-label="Folder">
                    {asset.folder_id
                      ? <span style={s.folderTag}><FolderTinyIcon /> {folderMap[asset.folder_id] || '…'}</span>
                      : <span style={{ color: '#c3c9d1' }}>—</span>}
                  </td>
                  <td style={s.td} className="hide-mobile" data-label="Keywords">
                    <div style={s.kwRow}>
                      {(asset.keywords || '').split(/[ ,]+/).filter(Boolean).slice(0, 4).map((k, i) => (
                        <span key={i} style={s.kwTag}>{k}</span>
                      ))}
                    </div>
                  </td>
                  <td style={s.td} className="hide-mobile" data-label="File">
                    <span style={{ fontSize: 11, color: '#8a929d' }}>{asset.filename || '—'}</span>
                  </td>
                  <td style={{ ...s.td, textAlign: 'right' }} data-label="">
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <button style={s.editBtn} onClick={() => openEditModal(asset)}>Edit</button>
                      {asset.uploaded_by && (
                        <button style={s.removeBtn} onClick={() => handleDelete(asset.id)}>Remove</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add asset modal */}
      {modalOpen && (
        <div style={s.backdrop} onClick={closeModal}>
          <div className="admin-modal-card" style={s.modalCard} onClick={(e) => e.stopPropagation()}>
            <button style={s.modalClose} onClick={closeModal}>×</button>
            <p style={s.eyebrow}>ASSET CATALOGUE</p>
            <h2 style={s.modalH2}>Add an asset</h2>
            <form onSubmit={handleSubmit}>
              <label style={s.label}>
                Asset title
                <input
                  style={s.input}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required placeholder="e.g. SIMBA product launch kit"
                />
              </label>
              <label style={s.label}>
                Category
                <select
                  style={s.input}
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value, folder_id: '' }))}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label style={s.label}>
                Folder <span style={s.optionalHint}>optional — group assets for an event or campaign</span>
                <FolderPicker
                  category={form.category}
                  value={form.folder_id}
                  onChange={(v) => setForm((f) => ({ ...f, folder_id: v }))}
                />
              </label>
              <label style={s.label}>
                Search keywords
                <textarea
                  style={{ ...s.input, minHeight: 76, resize: 'vertical' }}
                  value={form.keywords}
                  onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))}
                  required placeholder="simba, electric vehicle, launch, dealer"
                />
              </label>
              <label style={{ ...s.label, cursor: 'pointer' }}>
                Upload file
                <div
                  style={{ ...s.uploadZone, ...(dragOver ? s.uploadActive : {}) }}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                >
                  <UploadIcon />
                  <p style={{ fontSize: 12, color: '#74808b', margin: '4px 0 2px', fontWeight: 500 }}>
                    Drag & drop or{' '}
                    <span style={{ color: '#1b3a62', textDecoration: 'underline' }}>browse files</span>
                  </p>
                  <small style={{ fontSize: 10, color: '#9aa4ae' }}>PDF, JPG, PNG, MP4, ZIP</small>
                  <input
                    ref={fileRef} type="file" hidden
                    accept=".pdf,.jpg,.jpeg,.png,.mp4,.zip,.ai,.eps,.psd,.svg,.pptx"
                    onChange={(e) => setFile(e.target.files[0] || null)}
                  />
                </div>
                {file && (
                  <p style={{ fontSize: 11, color: '#277451', fontWeight: 600, margin: '4px 0 0' }}>
                    ✓ {file.name}
                  </p>
                )}
              </label>
              <UploadProgressBar percent={uploadProgress} />
              {formError && <p style={{ color: '#ba3737', fontSize: 11, margin: '8px 0 0' }}>{formError}</p>}
              <button type="submit" disabled={submitting} style={{ ...s.primaryBtn, width: '100%', justifyContent: 'center', marginTop: 10 }}>
                {submitting ? 'Publishing…' : 'Publish asset'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit asset modal */}
      {editModalOpen && editAsset && (
        <div style={s.backdrop} onClick={closeEditModal}>
          <div className="admin-modal-card" style={s.modalCard} onClick={(e) => e.stopPropagation()}>
            <button style={s.modalClose} onClick={closeEditModal}>×</button>
            <p style={s.eyebrow}>ASSET CATALOGUE</p>
            <h2 style={s.modalH2}>Edit asset</h2>
            <form onSubmit={handleEditSubmit}>
              <label style={s.label}>
                Asset title
                <input
                  style={s.input}
                  value={editForm.title}
                  onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                  required placeholder="e.g. SIMBA product launch kit"
                />
              </label>
              <label style={s.label}>
                Category
                <select
                  style={s.input}
                  value={editForm.category}
                  onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value, folder_id: '' }))}
                >
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label style={s.label}>
                Folder <span style={s.optionalHint}>optional — group assets for an event or campaign</span>
                <FolderPicker
                  category={editForm.category}
                  value={editForm.folder_id}
                  onChange={(v) => setEditForm((f) => ({ ...f, folder_id: v }))}
                />
              </label>
              <label style={s.label}>
                Search keywords
                <textarea
                  style={{ ...s.input, minHeight: 76, resize: 'vertical' }}
                  value={editForm.keywords}
                  onChange={(e) => setEditForm((f) => ({ ...f, keywords: e.target.value }))}
                  placeholder="simba, electric vehicle, launch, dealer"
                />
              </label>
              <label style={{ ...s.label, cursor: 'pointer' }}>
                Replace file <span style={{ fontWeight: 400, color: '#9aa4ae' }}>(optional)</span>
                <div
                  style={{ ...s.uploadZone, ...(editDragOver ? s.uploadActive : {}) }}
                  onDragOver={(e) => { e.preventDefault(); setEditDragOver(true); }}
                  onDragLeave={() => setEditDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setEditDragOver(false); const f = e.dataTransfer.files[0]; if (f) setEditFile(f); }}
                  onClick={() => editFileRef.current?.click()}
                >
                  <UploadIcon />
                  <p style={{ fontSize: 12, color: '#74808b', margin: '4px 0 2px', fontWeight: 500 }}>
                    {editAsset.filename
                      ? <><span style={{ color: '#1b3a62' }}>{editAsset.filename}</span> — drag a new file to replace</>
                      : <>Drag & drop or <span style={{ color: '#1b3a62', textDecoration: 'underline' }}>browse files</span></>
                    }
                  </p>
                  <small style={{ fontSize: 10, color: '#9aa4ae' }}>PDF, JPG, PNG, MP4, ZIP</small>
                  <input
                    ref={editFileRef} type="file" hidden
                    accept=".pdf,.jpg,.jpeg,.png,.mp4,.zip,.ai,.eps,.psd,.svg,.pptx"
                    onChange={(e) => setEditFile(e.target.files[0] || null)}
                  />
                </div>
                {editFile && (
                  <p style={{ fontSize: 11, color: '#277451', fontWeight: 600, margin: '4px 0 0' }}>
                    ✓ {editFile.name} (will replace existing file)
                  </p>
                )}
              </label>
              <UploadProgressBar percent={editUploadProgress} />
              {editFormError && <p style={{ color: '#ba3737', fontSize: 11, margin: '8px 0 0' }}>{editFormError}</p>}
              <button type="submit" disabled={editSubmitting} style={{ ...s.primaryBtn, width: '100%', justifyContent: 'center', marginTop: 10 }}>
                {editSubmitting ? 'Saving…' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Bulk upload modal — many files of any type at once, e.g. an event's photo dump */}
      {bulkOpen && (
        <div style={s.backdrop} onClick={closeBulkModal}>
          <div className="admin-modal-card" style={{ ...s.modalCard, width: 'min(640px, 94vw)' }} onClick={(e) => e.stopPropagation()}>
            <button style={s.modalClose} onClick={closeBulkModal}>×</button>
            <p style={s.eyebrow}>ASSET CATALOGUE</p>
            <h2 style={s.modalH2}>Add files in bulk</h2>
            <form onSubmit={handleBulkSubmit}>
              <div className="two-col-field" style={s.twoCol}>
                <label style={s.label}>
                  Category
                  <select
                    style={s.input}
                    value={bulkCategory}
                    onChange={(e) => { setBulkCategory(e.target.value); setBulkFolderId(''); }}
                  >
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label style={s.label}>
                  Folder <span style={s.optionalHint}>e.g. an event</span>
                  <FolderPicker category={bulkCategory} value={bulkFolderId} onChange={setBulkFolderId} />
                </label>
              </div>

              <label style={{ ...s.label, cursor: 'pointer' }}>
                Files
                <div
                  style={{ ...s.uploadZone, ...(bulkDragOver ? s.uploadActive : {}) }}
                  onDragOver={(e) => { e.preventDefault(); setBulkDragOver(true); }}
                  onDragLeave={() => setBulkDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setBulkDragOver(false); if (e.dataTransfer.files.length) addBulkFiles(e.dataTransfer.files); }}
                  onClick={() => bulkFileRef.current?.click()}
                >
                  <UploadIcon />
                  <p style={{ fontSize: 12, color: '#74808b', margin: '4px 0 2px', fontWeight: 500 }}>
                    Drag & drop multiple files or{' '}
                    <span style={{ color: '#1b3a62', textDecoration: 'underline' }}>browse</span>
                  </p>
                  <small style={{ fontSize: 10, color: '#9aa4ae' }}>PDF, JPG, PNG, MP4, ZIP, PPTX and more — add more any time before publishing</small>
                  <input
                    ref={bulkFileRef} type="file" hidden multiple
                    accept=".pdf,.jpg,.jpeg,.png,.mp4,.zip,.ai,.eps,.psd,.svg,.pptx"
                    onChange={(e) => { if (e.target.files.length) addBulkFiles(e.target.files); e.target.value = ''; }}
                  />
                </div>
              </label>

              {bulkFiles.length > 0 && (
                <div style={s.bulkList}>
                  {bulkFiles.map((item, i) => (
                    <div key={item.id} style={s.bulkRow}>
                      <span style={s.bulkFileIcon}><FileTinyIcon /></span>
                      <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
                        <input
                          style={s.bulkInput}
                          value={item.title}
                          placeholder="Title"
                          onChange={(e) => setBulkFiles((prev) => prev.map((it, idx) => idx === i ? { ...it, title: e.target.value } : it))}
                        />
                        <input
                          style={s.bulkInput}
                          value={item.keywords}
                          placeholder="Keywords (optional)"
                          onChange={(e) => setBulkFiles((prev) => prev.map((it, idx) => idx === i ? { ...it, keywords: e.target.value } : it))}
                        />
                      </div>
                      <button
                        type="button"
                        style={s.bulkRemoveBtn}
                        onClick={() => setBulkFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label={`Remove ${item.file.name}`}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <UploadProgressBar percent={bulkUploadProgress} />
              {bulkError && <p style={{ color: '#ba3737', fontSize: 11, margin: '10px 0 0' }}>{bulkError}</p>}
              <button
                type="submit"
                disabled={bulkSubmitting || bulkFiles.length === 0}
                style={{ ...s.primaryBtn, width: '100%', justifyContent: 'center', marginTop: 10 }}
              >
                {bulkSubmitting
                  ? 'Publishing…'
                  : `Publish ${bulkFiles.length || ''} ${bulkFiles.length === 1 ? 'asset' : 'assets'}`.trim()}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Folder picker (select existing or create new, scoped to a category) ── */
function FolderPicker({ category, value, onChange, disabled }) {
  const [folders, setFolders]     = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName]     = useState('');
  const [creating, setCreating]   = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => {
    let cancelled = false;
    getFolders(category)
      .then((data) => { if (!cancelled) setFolders(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setFolders([]); });
    setShowCreate(false);
    setError('');
    return () => { cancelled = true; };
  }, [category]);

  const handleSelect = (e) => {
    const val = e.target.value;
    if (val === '__new__') { setShowCreate(true); setNewName(''); return; }
    onChange(val);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true); setError('');
    try {
      const folder = await createFolder(newName.trim(), category);
      setFolders((prev) => [...prev, folder].sort((a, b) => a.name.localeCompare(b.name)));
      onChange(String(folder.id));
      setShowCreate(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create folder.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div>
      <select style={s.input} value={showCreate ? '__new__' : (value || '')} onChange={handleSelect} disabled={disabled}>
        <option value="">No folder</option>
        {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        <option value="__new__">+ New folder…</option>
      </select>
      {showCreate && (
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input
            style={{ ...s.input, flex: 1 }}
            placeholder="e.g. Dealer Summit 2026"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCreate(); } }}
            autoFocus
          />
          <button type="button" style={s.smallBtn} onClick={handleCreate} disabled={creating || !newName.trim()}>
            {creating ? '…' : 'Create'}
          </button>
          <button type="button" style={s.smallGhostBtn} onClick={() => setShowCreate(false)}>Cancel</button>
        </div>
      )}
      {error && <p style={{ color: '#ba3737', fontSize: 11, margin: '6px 0 0' }}>{error}</p>}
    </div>
  );
}

/* ── Small components ──────────────────────────────────────── */
function UploadProgressBar({ percent }) {
  if (percent === null || percent === undefined) return null;
  return (
    <div style={s.progressWrap}>
      <div style={s.progressTrack}>
        <div style={{ ...s.progressFill, width: `${percent}%` }} />
      </div>
      <span style={s.progressLabel}>{percent < 100 ? `Uploading… ${percent}%` : 'Finishing up…'}</span>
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
  return <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
}
function SearchIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="#9198a2" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" style={{ flexShrink: 0 }}>
      <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" />
    </svg>
  );
}
function StackIcon() {
  return (
    <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" />
    </svg>
  );
}
function FolderTinyIcon() {
  return (
    <svg width={11} height={11} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}
function FileTinyIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="#8a929d" strokeWidth={1.8} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
    </svg>
  );
}
function UploadIcon() {
  return (
    <svg width={28} height={28} fill="none" stroke="#9aa4ae" strokeWidth={1.8} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  );
}

const s = {
  toolbar: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  searchBox: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: '#fff', border: '1px solid #e5e9ed', borderRadius: 9,
    padding: '9px 12px', maxWidth: 420, marginBottom: 18,
  },
  searchInput: {
    border: 0, outline: 0, background: 'transparent', width: '100%',
    font: "13px 'Satoshi', sans-serif", color: '#24303a',
  },
  searchClearBtn: {
    border: 0, background: 'none', cursor: 'pointer', color: '#9aa4ae',
    fontSize: 17, lineHeight: 1, padding: 0, flexShrink: 0,
  },
  eyebrow: { font: "600 9.5px 'Courier New', monospace", letterSpacing: '0.1em', color: '#9198a2', margin: '0 0 4px', textTransform: 'uppercase' },
  h1: { fontSize: 22, letterSpacing: -0.7, margin: 0, fontWeight: 600 },
  primaryBtn: {
    background: '#1b3a62', color: '#fff', border: 0, borderRadius: 8,
    padding: '10px 16px', font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer', display: 'inline-flex', gap: 7, alignItems: 'center',
  },
  secondaryBtn: {
    background: '#fff', color: '#1b3a62', border: '1px solid #d0dae8', borderRadius: 8,
    padding: '10px 16px', font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer', display: 'inline-flex', gap: 7, alignItems: 'center',
  },
  optionalHint: { fontWeight: 400, color: '#9aa4ae', textTransform: 'none', letterSpacing: 0, marginLeft: 4 },
  progressWrap: { margin: '10px 0 0' },
  progressTrack: { height: 6, background: '#e5e9ed', borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', background: '#1b3a62', borderRadius: 999, transition: 'width 0.15s ease' },
  progressLabel: { display: 'block', fontSize: 11, color: '#74808b', fontWeight: 500, margin: '5px 0 0' },
  folderTag: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    background: '#f1f4f7', color: '#4c5660', borderRadius: 5,
    padding: '3px 8px', fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap',
  },
  twoCol: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' },
  bulkList: {
    display: 'flex', flexDirection: 'column', gap: 8,
    maxHeight: 260, overflowY: 'auto', margin: '4px 0 0', padding: 2,
  },
  bulkRow: {
    display: 'flex', gap: 10, alignItems: 'flex-start',
    background: '#f7f9fb', border: '1px solid #eef1f4', borderRadius: 8, padding: 10,
  },
  bulkFileIcon: { flexShrink: 0, marginTop: 4 },
  bulkInput: {
    border: '1px solid #e5e9ed', borderRadius: 6, padding: '6px 9px',
    font: "12px 'Satoshi', sans-serif", outline: 0, width: '100%', color: '#24303a',
    boxSizing: 'border-box', background: '#fff',
  },
  bulkRemoveBtn: {
    border: 0, background: 'none', color: '#9aa4ae', fontSize: 18,
    lineHeight: 1, cursor: 'pointer', padding: '2px 4px', flexShrink: 0,
  },
  smallBtn: {
    background: '#1b3a62', color: '#fff', border: 0, borderRadius: 6,
    padding: '0 12px', font: "600 12px 'Satoshi', sans-serif", cursor: 'pointer', whiteSpace: 'nowrap',
  },
  smallGhostBtn: {
    background: '#fff', color: '#657483', border: '1px solid #e5e9ed', borderRadius: 6,
    padding: '0 10px', font: "12px 'Satoshi', sans-serif", cursor: 'pointer', whiteSpace: 'nowrap',
  },
  tableWrap: { background: '#fff', border: '1px solid #e5e9ed', borderRadius: 12, overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left', background: '#fafbfd', color: '#8a98a6',
    fontSize: 10, letterSpacing: '0.07em', fontWeight: 600,
    padding: '11px 16px', borderBottom: '1px solid #e5e9ed',
  },
  td: { padding: '13px 16px', borderTop: '1px solid #f0f2f5', fontSize: 12, verticalAlign: 'middle' },
  catTag: {
    background: '#eaf0f7', color: '#1b3a62', borderRadius: 5,
    padding: '3px 8px', fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
  },
  kwRow: { display: 'flex', flexWrap: 'wrap', gap: 4 },
  kwTag: { background: '#f1f4f7', borderRadius: 4, padding: '2px 6px', fontSize: 10, color: '#61707e' },
  removeBtn: {
    border: '1px solid #f0d0d0', background: '#fff9f9', borderRadius: 6,
    padding: '5px 10px', fontSize: 11, color: '#ba3737',
    cursor: 'pointer', fontFamily: "'Satoshi', sans-serif",
  },
  editBtn: {
    border: '1px solid #d0dae8', background: '#f5f7fa', borderRadius: 6,
    padding: '5px 10px', fontSize: 11, color: '#1b3a62',
    cursor: 'pointer', fontFamily: "'Satoshi', sans-serif",
  },
  empty: {
    background: '#fff', border: '1px solid #e5e9ed', borderRadius: 12,
    padding: '60px 20px', textAlign: 'center',
  },
  backdrop: { position: 'fixed', inset: 0, background: '#16223088', backdropFilter: 'blur(3px)', zIndex: 10, display: 'grid', placeItems: 'center' },
  modalCard: {
    width: 'min(480px, 92vw)', background: '#fff', borderRadius: 16, padding: 32,
    position: 'relative', boxShadow: '0 24px 60px #101d2b33',
    maxHeight: '92vh', overflowY: 'auto',
  },
  modalClose: { position: 'absolute', right: 14, top: 12, border: 0, background: 'none', fontSize: 22, color: '#6f7c88', cursor: 'pointer', lineHeight: 1 },
  modalH2: { fontSize: 21, letterSpacing: -0.7, margin: '0 0 20px' },
  label: { display: 'grid', gap: 7, fontSize: 11, fontWeight: 600, color: '#4c5660', marginBottom: 14 },
  input: {
    border: '1px solid #e5e9ed', borderRadius: 8, padding: '10px 12px',
    font: "13px 'Satoshi', sans-serif", outline: 0, width: '100%', color: '#24303a',
    boxSizing: 'border-box',
  },
  uploadZone: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
    border: '2px dashed #e5e9ed', borderRadius: 10, padding: '20px 16px',
    textAlign: 'center', cursor: 'pointer', background: '#f7f9fb',
    transition: 'border-color 0.15s, background 0.15s',
  },
  uploadActive: { borderColor: '#1b3a62', background: '#eaf0f7' },
};
