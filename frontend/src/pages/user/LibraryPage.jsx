import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getAssets, downloadAssetFile, getAssetFileBlobUrl, getFolders } from '../../api.js';
import AssetPreviewLightbox from '../../components/AssetPreviewLightbox.jsx';

const FILTERS = ['All', 'Videos', 'Photos', 'Documents', 'Brand assets', 'Social media', 'Collaterals'];

export default function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCategory = searchParams.get('category') || '';
  const urlQ = searchParams.get('q') || '';
  const urlFolder = searchParams.get('folder') || '';

  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState(urlCategory || 'All');
  const [searchQuery, setSearchQuery] = useState(urlQ);
  const [activeFolderId, setActiveFolderId] = useState(urlFolder);
  const [folders, setFolders] = useState([]);
  const [previewAsset, setPreviewAsset] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    setActiveFilter(urlCategory || 'All');
    setSearchQuery(urlQ);
    setActiveFolderId(urlFolder);
  }, [urlCategory, urlQ, urlFolder]);

  // Folders nest inside a category, so they're only meaningful once one is picked.
  useEffect(() => {
    if (activeFilter === 'All') { setFolders([]); return; }
    let cancelled = false;
    getFolders(activeFilter)
      .then((data) => { if (!cancelled) setFolders(Array.isArray(data) ? data : []); })
      .catch(() => { if (!cancelled) setFolders([]); });
    return () => { cancelled = true; };
  }, [activeFilter]);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (activeFilter !== 'All') params.category = activeFilter;
    if (activeFolderId) params.folder_id = activeFolderId;
    if (searchQuery) params.q = searchQuery;

    getAssets(params)
      .then((data) => setAssets(Array.isArray(data) ? data : []))
      .catch(() => setAssets([]))
      .finally(() => setLoading(false));
  }, [activeFilter, activeFolderId, searchQuery]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2800); };

  const handleDownload = async (asset) => {
    try {
      showToast('Download started');
      await downloadAssetFile(asset.id, asset.filename || asset.title);
    } catch { showToast('Download failed'); }
  };

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    setSearchParams((prev) => {
      if (filter !== 'All') prev.set('category', filter);
      else prev.delete('category');
      prev.delete('folder');
      prev.delete('q');
      return prev;
    });
  };

  const handleFolderChange = (folderId) => {
    setSearchParams((prev) => {
      if (folderId) prev.set('folder', folderId);
      else prev.delete('folder');
      return prev;
    });
  };

  const folderName = activeFolderId ? folders.find((f) => String(f.id) === String(activeFolderId))?.name : '';

  // Drive-style browsing: at a category's root (no folder open, not searching),
  // folders appear as tiles you navigate into, and only "loose" assets (not
  // filed in any folder) sit alongside them — assets inside a folder only
  // show once you've opened that folder, never at the root too.
  const showFolderTiles = activeFilter !== 'All' && !activeFolderId && !searchQuery && folders.length > 0;
  const visibleAssets = showFolderTiles ? assets.filter((a) => !a.folder_id) : assets;
  const totalItems = (showFolderTiles ? folders.length : 0) + visibleAssets.length;

  return (
    <div>
      <section style={s.header}>
        <p style={s.eyebrow}>ASSET LIBRARY</p>
        <h1 style={s.h1}>Browse all assets</h1>
      </section>

      {/* Search */}
      <div style={s.searchWrap}>
        <svg width={16} height={16} fill="none" stroke="#9198a2" strokeWidth={2} viewBox="0 0 24 24">
          <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
        </svg>
        <input
          style={s.searchInput}
          placeholder="Search assets..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              // Search always searches the whole category, not just whatever
              // folder happened to be open — otherwise results look scoped
              // with no breadcrumb around to explain why.
              setSearchParams((p) => {
                if (searchQuery) p.set('q', searchQuery); else p.delete('q');
                p.delete('folder');
                return p;
              });
            }
          }}
        />
        {searchQuery && (
          <button style={s.clearBtn} onClick={() => { setSearchQuery(''); setSearchParams((p) => { p.delete('q'); return p; }); }}>×</button>
        )}
      </div>

      {/* Filter pills */}
      <div style={s.filterRow}>
        {FILTERS.map((f) => (
          <button
            key={f}
            style={{ ...s.filterPill, ...(activeFilter === f ? s.filterActive : {}) }}
            onClick={() => handleFilterChange(f)}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Breadcrumb — only shown once you've navigated into a folder */}
      {activeFolderId && !searchQuery && (
        <nav style={s.breadcrumb}>
          <button style={s.breadcrumbLink} onClick={() => handleFolderChange('')}>
            <BackIcon /> {activeFilter}
          </button>
          <span style={s.breadcrumbSep}>/</span>
          <span style={s.breadcrumbCurrent}><FolderIconSmall /> {folderName || '…'}</span>
        </nav>
      )}

      <p style={s.resultsCount}>
        {loading ? 'Loading…' : (
          showFolderTiles
            ? `${folders.length} folder${folders.length !== 1 ? 's' : ''} · ${visibleAssets.length} asset${visibleAssets.length !== 1 ? 's' : ''}`
            : `${visibleAssets.length} asset${visibleAssets.length !== 1 ? 's' : ''}`
        )}
        {activeFilter && activeFilter !== 'All' && !activeFolderId ? ` in ${activeFilter}` : ''}
        {searchQuery ? ` matching "${searchQuery}"` : ''}
      </p>

      {loading ? (
        <div style={s.centre}><div style={s.spinner} /></div>
      ) : totalItems === 0 ? (
        <div style={s.emptyState}>
          <svg width={36} height={36} fill="none" stroke="#bbb" strokeWidth={1.5} viewBox="0 0 24 24">
            <rect x={3} y={3} width={18} height={18} rx={2} /><circle cx={8.5} cy={8.5} r={1.5} />
            <path d="m21 15-5-5L5 21" />
          </svg>
          <p style={{ color: '#74808b', fontSize: 13, margin: '10px 0' }}>
            {activeFolderId ? 'This folder is empty.' : 'No assets found.'}
          </p>
          <button style={s.resetBtn} onClick={() => { setActiveFilter('All'); setSearchQuery(''); setSearchParams({}); }}>
            Clear filters
          </button>
        </div>
      ) : (
        <div style={s.grid}>
          {showFolderTiles && folders.map((f) => (
            <FolderTile key={`folder-${f.id}`} folder={f} onOpen={() => handleFolderChange(f.id)} />
          ))}
          {visibleAssets.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              onDownload={handleDownload}
              onPreview={() => setPreviewAsset(asset)}
            />
          ))}
        </div>
      )}

      {/* Full-screen preview */}
      {previewAsset && (
        <AssetPreviewLightbox
          assets={visibleAssets}
          startId={previewAsset.id}
          onClose={() => setPreviewAsset(null)}
        />
      )}

      {toast && (
        <div style={s.toast}>
          <svg width={14} height={14} fill="none" stroke="#8fa8cc" strokeWidth={2.5} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          {toast}
        </div>
      )}
    </div>
  );
}

/* ── Asset card ────────────────────────────────────────────── */
function AssetCard({ asset, onDownload, onPreview }) {
  const ext = (asset.filename || '').split('.').pop().toUpperCase() || 'FILE';
  const tone = catTone(asset.category);
  const isImage = asset.mimetype?.startsWith('image/') ||
    /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(asset.filename || '');

  const [thumbUrl, setThumbUrl] = useState(null);
  const thumbRef = useRef(null);

  // Real per-asset thumbnails instead of a generic category icon shared by
  // every card — only fetched once the card actually scrolls into view,
  // since there's no server-side thumbnail generation to fall back on.
  useEffect(() => {
    if (!isImage || !asset.filename || !thumbRef.current) return;
    let cancelled = false;
    let objectUrl = null;

    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      getAssetFileBlobUrl(asset.id)
        .then((url) => {
          if (cancelled) { URL.revokeObjectURL(url); return; }
          objectUrl = url;
          setThumbUrl(url);
        })
        .catch(() => {});
    }, { rootMargin: '200px' });
    observer.observe(thumbRef.current);

    return () => {
      cancelled = true;
      observer.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [asset.id, asset.filename, isImage]);

  return (
    <article style={s.card}>
      <div ref={thumbRef} style={{ ...s.thumb, background: tone.bg }} onClick={onPreview}>
        {thumbUrl ? (
          <img src={thumbUrl} alt={asset.title} style={s.thumbImg} />
        ) : (
          <div style={s.thumbInner}>
            <span style={{ fontSize: 32, opacity: 0.55 }}>{tone.symbol}</span>
          </div>
        )}
        <span style={s.fileBadge}>{ext}</span>
        <button style={s.previewBtn} onClick={(e) => { e.stopPropagation(); onPreview(); }} title="Preview">
          <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </button>
      </div>
      <div style={s.cardInfo}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={s.cardTitle}>{asset.title}</h3>
          <p style={s.cardMeta}>{asset.category}</p>
          {asset.keywords && (
            <div style={s.keywords}>
              {asset.keywords.split(/[ ,]+/).filter(Boolean).slice(0, 3).map((k, i) => (
                <span key={i} style={s.kw}>{k}</span>
              ))}
            </div>
          )}
        </div>
        <button
          style={s.dlBtn2}
          onClick={(e) => { e.stopPropagation(); onDownload(asset); }}
          title="Download"
        >
          <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
        </button>
      </div>
    </article>
  );
}

/* ── Folder tile (Drive-style: a grid item you click into) ──── */
function FolderTile({ folder, onOpen }) {
  return (
    <button style={s.folderTile} onClick={onOpen}>
      <FolderIconBig />
      <span style={s.folderTileName}>{folder.name}</span>
    </button>
  );
}

function FolderIconSmall() {
  return (
    <svg width={11} height={11} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function FolderIconBig() {
  return (
    <svg width={38} height={38} fill="none" stroke="#f3bb41" strokeWidth={1.5} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  );
}

/* Category colour tones */
function catTone(category) {
  const map = {
    'Videos':           { bg: '#fff6df', symbol: '▶' },
    'Photos':           { bg: '#e8f0ee', symbol: '◒' },
    'Brand assets':     { bg: '#28323a', symbol: 'i' },
    'Collaterals':      { bg: '#f4efe7', symbol: '□' },
    'Social media':     { bg: '#f5e6e8', symbol: '♥' },
    'Presentations':    { bg: '#eae8f5', symbol: '▤' },
    'Factory & events': { bg: '#e8f0ee', symbol: '◎' },
    'Product assets':   { bg: '#fff6df', symbol: '⚡' },
  };
  return map[category] || { bg: '#f1f4f7', symbol: '◻' };
}

const s = {
  header:  { marginBottom: 24 },
  eyebrow: { font: "600 9.5px 'Courier New', monospace", letterSpacing: '0.1em', color: '#9198a2', margin: '0 0 8px', textTransform: 'uppercase' },
  h1:      { margin: 0, fontSize: 30, letterSpacing: -1.2, fontWeight: 600 },
  searchWrap: {
    display: 'flex', alignItems: 'center', gap: 10,
    background: '#fff', border: '1px solid #e5e9ed',
    borderRadius: 10, padding: '10px 14px', maxWidth: 460, marginBottom: 14,
  },
  searchInput: { border: 0, outline: 0, flex: 1, font: "13px 'Satoshi', sans-serif", color: '#24303a', background: 'transparent' },
  clearBtn: { border: 0, background: 'none', cursor: 'pointer', color: '#9aa4ae', fontSize: 18, lineHeight: 1, padding: 0 },
  filterRow: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 },
  filterPill: {
    border: '1px solid #e5e9ed', background: '#fff', borderRadius: 999,
    padding: '6px 14px', font: "500 12px 'Satoshi', sans-serif",
    color: '#657483', cursor: 'pointer',
    transition: 'background 0.12s, border-color 0.12s',
    userSelect: 'none',
  },
  filterActive: { background: '#1b3a62', borderColor: '#1b3a62', color: '#fff', fontWeight: 600 },
  breadcrumb: {
    display: 'flex', alignItems: 'center', gap: 8,
    marginBottom: 14, fontSize: 12.5,
  },
  breadcrumbLink: {
    border: 0, background: 'none', padding: 0, cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', gap: 5,
    color: '#1b3a62', fontWeight: 600, font: "600 12.5px 'Satoshi', sans-serif",
  },
  breadcrumbSep: { color: '#c3c9d1' },
  breadcrumbCurrent: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    color: '#4c5660', fontWeight: 600,
  },
  folderTile: {
    background: '#fff', border: '1px solid #e7e9ed', borderRadius: 12,
    height: 205, display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', gap: 10,
    cursor: 'pointer', padding: 16, textAlign: 'center',
    fontFamily: "'Satoshi', sans-serif",
  },
  folderTileName: {
    fontSize: 12.5, fontWeight: 600, color: '#24303a',
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%',
  },
  resultsCount: { fontSize: 11, color: '#9198a2', margin: '0 0 16px' },
  centre: { display: 'flex', justifyContent: 'center', padding: '60px 0' },
  spinner: {
    width: 30, height: 30, border: '3px solid #e5e9ed',
    borderTopColor: '#1b3a62', borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  },
  emptyState: {
    background: '#fff', border: '1px solid #e5e9ed', borderRadius: 12,
    padding: '60px 20px', textAlign: 'center', display: 'flex',
    flexDirection: 'column', alignItems: 'center',
  },
  resetBtn: {
    border: '1px solid #e5e9ed', background: '#fff', borderRadius: 8,
    padding: '8px 16px', font: "12px 'Satoshi', sans-serif",
    cursor: 'pointer', color: '#1b3a62',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
    gap: 14,
  },

  /* Card */
  card: { background: '#fff', border: '1px solid #e7e9ed', borderRadius: 12, overflow: 'hidden', cursor: 'pointer' },
  thumb: {
    height: 155, position: 'relative', display: 'flex',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  thumbInner: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  thumbImg: { width: '100%', height: '100%', objectFit: 'cover' },
  fileBadge: {
    position: 'absolute', left: 9, bottom: 9,
    background: 'rgba(25,30,37,0.75)', color: '#fff',
    borderRadius: 5, font: "9px 'Courier New', monospace",
    letterSpacing: '0.06em', padding: '4px 7px',
  },
  previewBtn: {
    position: 'absolute', right: 9, top: 9,
    border: 0, background: 'rgba(255,255,255,0.9)',
    width: 28, height: 28, borderRadius: 7,
    display: 'grid', placeItems: 'center', cursor: 'pointer',
    boxShadow: '0 1px 4px #0001',
  },
  cardInfo: { padding: '11px 12px 12px', display: 'flex', gap: 8, alignItems: 'flex-start' },
  cardTitle: { fontSize: 12, fontWeight: 600, letterSpacing: -0.3, margin: '0 0 3px' },
  cardMeta:  { margin: 0, color: '#8a929d', fontSize: 10 },
  keywords:  { display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 5 },
  kw: { background: '#f1f4f7', borderRadius: 4, padding: '2px 6px', fontSize: 9, color: '#61707e' },
  dlBtn2: {
    border: '1px solid #e7e9ed', background: '#fff', color: '#56606b',
    width: 28, height: 28, borderRadius: 7,
    display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0,
  },

  toast: {
    position: 'fixed', right: 28, bottom: 26,
    background: '#26313a', color: '#fff', borderRadius: 9,
    padding: '11px 14px', display: 'flex', alignItems: 'center', gap: 8,
    fontSize: 12, boxShadow: '0 8px 24px #18212b44', zIndex: 99,
  },
};
