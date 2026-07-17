import { useState, useEffect, useCallback } from 'react';
import { getAssetFileBlobUrl, downloadAssetFile } from '../api.js';

const isImageAsset = (asset) =>
  asset.mimetype?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(asset.filename || '');
const isVideoAsset = (asset) =>
  asset.mimetype?.startsWith('video/') || /\.(mp4|webm|ogg|mov)$/i.test(asset.filename || '');
const isPdfAsset = (asset) =>
  asset.mimetype === 'application/pdf' || /\.pdf$/i.test(asset.filename || '');

/**
 * Full-screen asset viewer — Drive-style: prev/next through the current
 * list, keyboard navigation, and a download action, on top of the same
 * blob-URL preview fetch every other preview surface in the app uses.
 *
 * Props:
 *   assets   — the list currently being browsed (for prev/next)
 *   startId  — id of the asset to open on
 *   onClose  — () => void
 */
export default function AssetPreviewLightbox({ assets, startId, onClose }) {
  const [index, setIndex] = useState(() => Math.max(0, assets.findIndex((a) => a.id === startId)));
  const [toast, setToast] = useState('');

  const asset = assets[index];
  const hasPrev = index > 0;
  const hasNext = index < assets.length - 1;

  const goPrev = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);
  const goNext = useCallback(() => setIndex((i) => Math.min(assets.length - 1, i + 1)), [assets.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, goPrev, goNext]);

  // Lock background scroll while the lightbox is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2600); };

  const handleDownload = async () => {
    try {
      showToast('Download started');
      await downloadAssetFile(asset.id, asset.filename || asset.title);
    } catch {
      showToast('Download failed');
    }
  };

  if (!asset) return null;

  return (
    <div style={s.overlay} onClick={onClose}>
      {/* Top bar */}
      <div style={s.topbar} onClick={(e) => e.stopPropagation()}>
        <button style={s.iconBtn} onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={s.eyebrow}>{asset.category}{asset.filename ? ` · ${asset.filename.split('.').pop().toUpperCase()}` : ''}</p>
          <h2 style={s.title}>{asset.title}</h2>
        </div>
        {asset.filename && (
          <button style={s.downloadBtn} onClick={handleDownload}>
            <DownloadIcon /> Download
          </button>
        )}
      </div>

      {/* Media */}
      <div style={s.mediaArea} onClick={(e) => e.stopPropagation()}>
        {hasPrev && (
          <button style={{ ...s.navBtn, left: 20 }} onClick={goPrev} aria-label="Previous">
            <ChevronIcon dir="left" />
          </button>
        )}
        <PreviewMedia asset={asset} />
        {hasNext && (
          <button style={{ ...s.navBtn, right: 20 }} onClick={goNext} aria-label="Next">
            <ChevronIcon dir="right" />
          </button>
        )}
      </div>

      <p style={s.counter}>{index + 1} of {assets.length}</p>

      {toast && <div style={s.toast}>{toast}</div>}
    </div>
  );
}

function PreviewMedia({ asset }) {
  const isImage = isImageAsset(asset);
  const isVideo = isVideoAsset(asset);
  const isPdf = isPdfAsset(asset);
  const previewable = asset.filename && (isImage || isVideo || isPdf);

  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!previewable) return;
    let cancelled = false;
    let objectUrl = null;
    setUrl(null); setFailed(false);
    getAssetFileBlobUrl(asset.id)
      .then((u) => { if (cancelled) { URL.revokeObjectURL(u); return; } objectUrl = u; setUrl(u); })
      .catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [asset.id, previewable]);

  const ext = (asset.filename || '').split('.').pop().toUpperCase() || 'FILE';

  if (previewable && failed) {
    return (
      <div style={s.placeholder}>
        <div style={s.placeholderBadge}>{ext}</div>
        <p style={{ color: '#e2a3a3', fontSize: 13, marginTop: 14 }}>Preview failed to load</p>
      </div>
    );
  }
  if (previewable && !url) {
    return <div style={s.spinner} />;
  }
  if (url && isImage) return <img src={url} alt={asset.title} style={s.imgMedia} />;
  if (url && isVideo) return <video src={url} controls autoPlay style={s.videoMedia} />;
  if (url && isPdf) return <iframe src={url} title={asset.title} style={s.pdfMedia} />;

  return (
    <div style={s.placeholder}>
      <div style={s.placeholderBadge}>{ext}</div>
      <p style={{ color: '#8a929d', fontSize: 13, marginTop: 14 }}>No preview available for this file type</p>
      <p style={{ color: '#5b6570', fontSize: 11 }}>Use Download to open it on your device</p>
    </div>
  );
}

function CloseIcon() {
  return <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>;
}
function DownloadIcon() {
  return <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>;
}
function ChevronIcon({ dir }) {
  return (
    <svg width={22} height={22} fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      {dir === 'left' ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 18l6-6-6-6" />}
    </svg>
  );
}

const s = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(10,12,16,0.96)',
    zIndex: 200, display: 'flex', flexDirection: 'column',
  },
  topbar: {
    display: 'flex', alignItems: 'center', gap: 16,
    padding: '16px 20px', flexShrink: 0,
  },
  iconBtn: {
    border: 0, background: 'rgba(255,255,255,0.08)', color: '#fff',
    width: 38, height: 38, borderRadius: '50%',
    display: 'grid', placeItems: 'center', cursor: 'pointer', flexShrink: 0,
  },
  eyebrow: {
    font: "600 9.5px 'Courier New', monospace", letterSpacing: '0.1em',
    color: '#9aa4ae', margin: '0 0 3px', textTransform: 'uppercase',
  },
  title: {
    fontSize: 15, fontWeight: 600, color: '#fff', margin: 0,
    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
  },
  downloadBtn: {
    background: '#1b3a62', color: '#fff', border: 0, borderRadius: 8,
    padding: '9px 16px', font: "600 13px 'Satoshi', sans-serif",
    display: 'inline-flex', gap: 7, alignItems: 'center', cursor: 'pointer', flexShrink: 0,
  },
  mediaArea: {
    flex: 1, position: 'relative', display: 'flex',
    alignItems: 'center', justifyContent: 'center',
    padding: '0 70px 30px', minHeight: 0,
  },
  navBtn: {
    position: 'absolute', top: '50%', transform: 'translateY(-50%)',
    border: 0, background: 'rgba(255,255,255,0.08)', color: '#fff',
    width: 44, height: 44, borderRadius: '50%',
    display: 'grid', placeItems: 'center', cursor: 'pointer', zIndex: 2,
  },
  imgMedia: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 4 },
  videoMedia: { maxWidth: '100%', maxHeight: '100%', borderRadius: 4 },
  pdfMedia: { width: '100%', height: '100%', border: 0, borderRadius: 4, background: '#fff' },
  placeholder: { textAlign: 'center' },
  placeholderBadge: {
    display: 'inline-block', background: 'rgba(255,255,255,0.1)', color: '#fff',
    borderRadius: 8, font: "700 26px 'Courier New', monospace", letterSpacing: '0.05em', padding: '16px 26px',
  },
  spinner: {
    width: 34, height: 34, border: '3px solid rgba(255,255,255,0.15)',
    borderTopColor: '#8fa8cc', borderRadius: '50%', animation: 'spin 0.7s linear infinite',
  },
  counter: {
    textAlign: 'center', color: '#8a929d', fontSize: 11.5,
    margin: '0 0 16px', flexShrink: 0,
  },
  toast: {
    position: 'fixed', right: 24, bottom: 24,
    background: '#26313a', color: '#fff', borderRadius: 9,
    padding: '11px 16px', fontSize: 12.5, boxShadow: '0 8px 24px #00000044', zIndex: 210,
  },
};
