import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getAssets, downloadAssetFile, getAssetFileBlobUrl } from '../../api.js';
import AssetPreviewLightbox from '../../components/AssetPreviewLightbox.jsx';

const isImageAsset = (asset) =>
  asset.mimetype?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(asset.filename || '');

const categories = [
  { label: 'Videos',        cat: 'Videos',        color: '#f5c453', textColor: '#1f2937', size: 'large' },
  { label: 'Photos',        cat: 'Photos',        color: '#e3e8e8', textColor: '#1f2937', size: 'normal' },
  { label: 'Brand assets',  cat: 'Brand assets',  color: '#28323a', textColor: '#fff',    size: 'normal' },
  { label: 'Collaterals',   cat: 'Collaterals',   color: '#eee8db', textColor: '#1f2937', size: 'small' },
  { label: 'Social media',  cat: 'Social media',  color: '#e7d2d1', textColor: '#1f2937', size: 'small' },
];

const assetCounts = {
  'Videos': '128 ASSETS',
  'Photos': '1,248 ASSETS',
  'Brand assets': '42 ASSETS',
  'Collaterals': '86 ASSETS',
  'Social media': '316 ASSETS',
};

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [assets, setAssets] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewAsset, setPreviewAsset] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    getAssets()
      .then((data) => setAssets(Array.isArray(data) ? data.slice(0, 4) : []))
      .catch(() => {});
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleDownload = async (asset) => {
    try {
      showToast('Download started');
      await downloadAssetFile(asset.id, asset.filename || asset.title);
    } catch {
      showToast('Download failed');
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/user/library?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'there';

  return (
    <div>
      {/* Welcome */}
      <section className="home-welcome" style={s.welcome}>
        <div>
          <p style={s.eyebrow}>MARKETING RESOURCE PORTAL</p>
          <h1 style={s.h1}>
            Everything your team needs.<br />
            <em style={s.em}>All in one place.</em>
          </h1>
          <p style={s.introCopy}>
            Find approved visuals, campaigns, product materials, and more — without the hunt.
          </p>
        </div>
        <div style={s.welcomeMeta}>
          <span>LAST UPDATED</span>
          <strong style={s.metaStrong}>Today, 10:42 AM</strong>
        </div>
      </section>

      {/* Hero search */}
      <section className="home-quick-search" style={s.quickSearch}>
        <div style={s.searchIconWrap}>
          <svg width={23} height={23} fill="none" stroke="#6f7885" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
          </svg>
        </div>
        <form onSubmit={handleSearch} style={{ flex: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <input
            style={{ ...s.heroInput, minWidth: 0 }}
            placeholder="What are you looking for?"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" style={s.searchBtn}>
            Search
            <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
              <path d="M7 17 17 7M7 7h10v10" />
            </svg>
          </button>
        </form>
        <div className="home-suggestions" style={s.suggestions}>
          <span>Try:</span>
          {['SIMBA brochure', 'Factory photos', 'Brand logo'].map((q) => (
            <button
              key={q}
              style={s.suggestionBtn}
              onClick={() => navigate(`/user/library?q=${encodeURIComponent(q)}`)}
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {/* Browse section */}
      <section style={s.sectionHeading}>
        <div>
          <p style={s.eyebrow}>EXPLORE</p>
          <h2 style={s.sectionH2}>Browse the library</h2>
        </div>
        <Link to="/user/library" style={s.textButton}>
          View all assets →
        </Link>
      </section>

      {/* Bento grid */}
      <section className="home-bento-grid" style={s.bentoGrid}>
        {categories.map((cat) => (
          <Link
            key={cat.cat}
            to={`/user/library?category=${encodeURIComponent(cat.cat)}`}
            className={cat.size === 'large' ? 'cat-large' : ''}
            style={{
              ...s.categoryCard,
              background: cat.color,
              color: cat.textColor,
              ...(cat.size === 'small' ? s.catSmall : {}),
            }}
          >
            {cat.size === 'large' && <div style={s.catOrb} />}
            <div style={s.catIcon}>
              <CatSvg cat={cat.cat} />
            </div>
            <div>
              <span style={{ font: "500 10px 'Satoshi', sans-serif", opacity: 0.6 }}>
                {assetCounts[cat.cat]}
              </span>
              <h3 style={{ ...s.catH3, ...(cat.size === 'large' ? { fontSize: 30 } : {}) }}>
                {cat.label}
              </h3>
              {cat.size !== 'small' && (
                <p style={{ margin: 0, fontSize: 12, opacity: 0.7 }}>
                  {cat.cat === 'Videos' && 'Product films, campaign edits & more'}
                  {cat.cat === 'Photos' && 'Products, people, places'}
                  {cat.cat === 'Brand assets' && 'Logos, fonts & guidelines'}
                </p>
              )}
            </div>
            <svg
              width={17} height={17}
              style={{ position: 'absolute', right: 20, bottom: 20, opacity: 0.75 }}
              fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round"
            >
              <path d="M7 17 17 7M7 7h10v10" />
            </svg>
          </Link>
        ))}
      </section>

      {/* Recently added */}
      <section style={{ ...s.sectionHeading, marginTop: 62 }}>
        <div>
          <p style={s.eyebrow}>FRESHLY ADDED</p>
          <h2 style={s.sectionH2}>Recently added</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Link to="/user/library" style={s.textButton}>See all →</Link>
        </div>
      </section>

      {assets.length > 0 ? (
        <section className="home-assets-grid" style={s.assetsGrid}>
          {assets.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              onDownload={handleDownload}
              onPreview={() => setPreviewAsset(asset)}
            />
          ))}
        </section>
      ) : (
        <div style={s.emptyState}>
          <p style={{ color: '#74808b', fontSize: 13 }}>No assets available yet.</p>
        </div>
      )}

      {/* Full-screen preview */}
      {previewAsset && (
        <AssetPreviewLightbox
          assets={assets}
          startId={previewAsset.id}
          onClose={() => setPreviewAsset(null)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div style={s.toast}>
          <svg width={16} height={16} fill="none" stroke="#8fa8cc" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          {toast}
        </div>
      )}
    </div>
  );
}

function AssetCard({ asset, onDownload, onPreview }) {
  const [thumbUrl, setThumbUrl] = useState(null);
  const thumbRef = useRef(null);

  // Real per-asset thumbnail instead of a generic placeholder icon, fetched
  // lazily once the card is actually visible (no server-side thumbnails exist).
  useEffect(() => {
    if (!isImageAsset(asset) || !asset.filename || !thumbRef.current) return;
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
    return () => { cancelled = true; observer.disconnect(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [asset.id, asset.filename]);

  return (
    <article style={s.assetCard}>
      <div ref={thumbRef} style={s.thumb}>
        {thumbUrl ? (
          <img src={thumbUrl} alt={asset.title} style={s.thumbImg} />
        ) : (
          <div style={s.thumbPlaceholder}>
            <svg width={28} height={28} fill="none" stroke="#aaa" strokeWidth={1.5} viewBox="0 0 24 24">
              <rect x={3} y={3} width={18} height={18} rx={2} />
              <circle cx={8.5} cy={8.5} r={1.5} /><path d="m21 15-5-5L5 21" />
            </svg>
          </div>
        )}
        <span style={s.fileBadge}>{(asset.filename || 'FILE').split('.').pop().toUpperCase()}</span>
        <button style={s.thumbAction} onClick={onPreview} title="Preview">
          <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
        </button>
      </div>
      <div style={s.assetInfo}>
        <div>
          <h3 style={{ fontSize: 13, letterSpacing: -0.3, margin: '0 0 6px', fontWeight: 600 }}>
            {asset.title}
          </h3>
          <p style={{ margin: 0, color: '#8a929d', fontSize: 10 }}>
            {asset.category} · {asset.filename?.split('.').pop().toUpperCase() || 'FILE'}
          </p>
        </div>
        <button style={s.downloadBtn} onClick={() => onDownload(asset)} title="Download">
          <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
          </svg>
        </button>
      </div>
    </article>
  );
}

function CatSvg({ cat }) {
  const paths = {
    'Videos': 'M5 3l14 9-14 9V3z',
    'Photos': 'M21 15.5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8zM3 9h18',
    'Brand assets': 'M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
    'Collaterals': 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z',
    'Social media': 'M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z',
  };
  return (
    <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.7} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[cat] || 'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'} />
    </svg>
  );
}

const s = {
  welcome: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  eyebrow: {
    font: "500 10px 'Satoshi', sans-serif",
    letterSpacing: '0.09em',
    color: '#9198a2',
    margin: '0 0 11px',
  },
  h1: {
    margin: 0,
    fontSize: 39,
    letterSpacing: -2.3,
    lineHeight: 1.13,
    fontWeight: 600,
  },
  em: {
    fontFamily: 'Georgia, serif',
    fontWeight: 400,
    color: '#929aa5',
    fontStyle: 'italic',
  },
  introCopy: { color: '#6b7280', lineHeight: 1.7, margin: '15px 0 0', fontSize: 14 },
  welcomeMeta: {
    textAlign: 'right',
    color: '#9ba1aa',
    font: "10px 'Satoshi', sans-serif",
    letterSpacing: '0.08em',
  },
  metaStrong: { color: '#4d5561', display: 'block', font: "500 11px 'Satoshi', sans-serif", marginTop: 6, letterSpacing: 0 },
  quickSearch: {
    minHeight: 109,
    borderRadius: 16,
    background: '#fff',
    border: '1px solid #e7e9ed',
    boxShadow: '0 8px 30px rgba(31,41,55,0.04)',
    display: 'flex',
    alignItems: 'center',
    padding: '18px 21px',
    position: 'relative',
    marginBottom: 59,
    gap: 12,
  },
  searchIconWrap: { color: '#6f7885', display: 'flex', alignItems: 'center', marginRight: 1 },
  heroInput: {
    fontSize: 19,
    letterSpacing: -0.4,
    outline: 0,
    border: 0,
    flex: 1,
    paddingRight: 15,
    fontFamily: "'Satoshi', sans-serif",
    background: 'transparent',
  },
  searchBtn: {
    background: '#1b3a62',
    color: '#fff',
    border: 0,
    borderRadius: 9,
    padding: '13px 17px',
    font: "600 12px 'Satoshi', sans-serif",
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    cursor: 'pointer',
  },
  suggestions: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    color: '#a0a5ad',
    fontSize: 10,
  },
  suggestionBtn: {
    border: 0,
    background: '#f5f6f7',
    color: '#69717d',
    borderRadius: 5,
    padding: '4px 7px',
    font: "10px 'Satoshi', sans-serif",
    cursor: 'pointer',
  },
  sectionHeading: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  sectionH2: { fontSize: 23, letterSpacing: -1.1, margin: 0 },
  textButton: {
    border: 0,
    background: 'transparent',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    color: '#626c78',
    font: "500 12px 'Satoshi', sans-serif",
    cursor: 'pointer',
    padding: 8,
    textDecoration: 'none',
  },
  bentoGrid: {
    display: 'grid',
    gap: 16,
  },
  categoryCard: {
    borderRadius: 16,
    position: 'relative',
    overflow: 'hidden',
    textDecoration: 'none',
    padding: 21,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    transition: 'transform 0.25s, box-shadow 0.25s',
    cursor: 'pointer',
  },
  catSmall: { padding: 19 },
  catIcon: {
    width: 35,
    height: 35,
    borderRadius: 10,
    background: 'rgba(255,255,255,0.45)',
    display: 'grid',
    placeItems: 'center',
  },
  catH3: { fontSize: 22, letterSpacing: -1, margin: '5px 0 4px' },
  catOrb: {
    width: 230,
    height: 230,
    border: '1px solid rgba(255,255,255,0.5)',
    borderRadius: '50%',
    position: 'absolute',
    right: -72,
    top: -68,
    boxShadow: 'inset 0 0 0 24px rgba(255,255,255,0.08)',
    pointerEvents: 'none',
  },
  assetsGrid: {
    display: 'grid',
    gap: 17,
  },
  assetCard: {
    background: '#fff',
    border: '1px solid #e7e9ed',
    borderRadius: 13,
    overflow: 'hidden',
  },
  thumb: {
    height: 175,
    position: 'relative',
    overflow: 'hidden',
    background: '#f1f4f7',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbPlaceholder: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: 0.6 },
  thumbImg: { width: '100%', height: '100%', objectFit: 'cover' },
  fileBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    background: 'rgba(27,32,38,0.8)',
    color: '#fff',
    borderRadius: 5,
    font: "9px 'Satoshi', sans-serif",
    letterSpacing: '0.06em',
    padding: '5px 7px',
  },
  thumbAction: {
    position: 'absolute',
    right: 10,
    top: 10,
    border: 0,
    background: 'rgba(255,255,255,0.92)',
    width: 28,
    height: 28,
    display: 'grid',
    placeItems: 'center',
    borderRadius: 7,
    cursor: 'pointer',
  },
  assetInfo: {
    padding: '13px 13px 14px',
    display: 'flex',
    justifyContent: 'space-between',
    gap: 8,
  },
  downloadBtn: {
    border: '1px solid #e7e9ed',
    background: '#fff',
    color: '#56606b',
    width: 29,
    height: 29,
    borderRadius: 7,
    display: 'grid',
    placeItems: 'center',
    cursor: 'pointer',
    flexShrink: 0,
    alignSelf: 'center',
  },
  emptyState: {
    background: '#fff',
    border: '1px solid #e7e9ed',
    borderRadius: 12,
    padding: '40px 20px',
    textAlign: 'center',
  },
  toast: {
    position: 'fixed',
    right: 30,
    bottom: 27,
    background: '#26313a',
    color: 'white',
    borderRadius: 9,
    padding: '12px 15px',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    fontSize: 12,
    boxShadow: '0 10px 28px #18212b33',
    zIndex: 99,
  },
};
