import { useState, useEffect, useCallback, useRef } from 'react';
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
  if (url && isImage) return <ZoomableImage src={url} alt={asset.title} />;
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

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const clampScale = (v) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, +v.toFixed(2)));

/**
 * Image viewer with scroll-wheel zoom, pinch-to-zoom, drag-to-pan once
 * zoomed, double-click/tap to toggle 2x, and 90°-step rotation — the
 * practical stand-in for "landscape/portrait" on a single image, since a
 * webpage can't rotate the device itself.
 */
function ZoomableImage({ src, alt }) {
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [interacting, setInteracting] = useState(false);

  const containerRef = useRef(null);
  const pointers = useRef(new Map());
  const dragStart = useRef(null);
  const pinchStart = useRef(null);

  // New image (navigated prev/next) — start fresh.
  useEffect(() => {
    setScale(1); setRotation(0); setPan({ x: 0, y: 0 });
  }, [src]);

  const zoomTo = (next) => {
    const clamped = clampScale(next);
    setScale(clamped);
    if (clamped === MIN_SCALE) setPan({ x: 0, y: 0 });
  };
  const zoomIn    = () => zoomTo(scale + 0.5);
  const zoomOut   = () => zoomTo(scale - 0.5);
  const resetZoom = () => { setScale(1); setPan({ x: 0, y: 0 }); };
  const rotate    = () => setRotation((r) => (r + 90) % 360);

  const handleWheel = (e) => {
    e.preventDefault();
    zoomTo(scale + (e.deltaY < 0 ? 0.25 : -0.25));
  };

  const handlePointerDown = (e) => {
    containerRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setInteracting(true);

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchStart.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale };
      dragStart.current = null;
    } else if (pointers.current.size === 1 && scale > MIN_SCALE) {
      dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handlePointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomTo(pinchStart.current.scale * (dist / pinchStart.current.dist));
    } else if (pointers.current.size === 1 && dragStart.current) {
      setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
    }
  };

  const endPointer = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) { dragStart.current = null; setInteracting(false); }
  };

  const handleDoubleClick = () => (scale > MIN_SCALE ? resetZoom() : zoomTo(2));

  return (
    <div
      ref={containerRef}
      style={{ ...s.zoomContainer, cursor: scale > MIN_SCALE ? (interacting ? 'grabbing' : 'grab') : 'default' }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onDoubleClick={handleDoubleClick}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        style={{
          ...s.imgMedia,
          transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation}deg) scale(${scale})`,
          transition: interacting ? 'none' : 'transform 0.15s ease',
          touchAction: 'none',
        }}
      />

      <div style={s.mediaControls} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
        <button
          style={{ ...s.mediaCtrlBtn, ...(scale <= MIN_SCALE ? s.mediaCtrlBtnDisabled : {}) }}
          onClick={zoomOut} disabled={scale <= MIN_SCALE} aria-label="Zoom out"
        >
          <MinusIcon />
        </button>
        <button style={s.mediaCtrlLabel} onClick={resetZoom} aria-label="Reset zoom">
          {Math.round(scale * 100)}%
        </button>
        <button
          style={{ ...s.mediaCtrlBtn, ...(scale >= MAX_SCALE ? s.mediaCtrlBtnDisabled : {}) }}
          onClick={zoomIn} disabled={scale >= MAX_SCALE} aria-label="Zoom in"
        >
          <PlusIcon />
        </button>
        <span style={s.mediaCtrlSep} />
        <button style={s.mediaCtrlBtn} onClick={rotate} aria-label="Rotate 90°">
          <RotateIcon />
        </button>
      </div>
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
function PlusIcon() {
  return <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>;
}
function MinusIcon() {
  return <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round"><path d="M5 12h14" /></svg>;
}
function RotateIcon() {
  return (
    <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 12a9 9 0 1 1 2.64 6.36" /><path d="M3 21v-6h6" />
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
  zoomContainer: {
    position: 'relative', width: '100%', height: '100%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  imgMedia: { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: 4, userSelect: 'none' },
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
  mediaControls: {
    position: 'absolute', bottom: 16, left: '50%', transform: 'translateX(-50%)',
    display: 'flex', alignItems: 'center', gap: 2,
    background: 'rgba(20,22,26,0.85)', backdropFilter: 'blur(6px)',
    borderRadius: 999, padding: 4, zIndex: 3,
  },
  mediaCtrlBtn: {
    border: 0, background: 'none', color: '#fff',
    width: 34, height: 34, borderRadius: '50%',
    display: 'grid', placeItems: 'center', cursor: 'pointer',
  },
  mediaCtrlBtnDisabled: { color: '#5a5f66', cursor: 'default' },
  mediaCtrlLabel: {
    border: 0, background: 'none', color: '#dfe3e7',
    fontSize: 11.5, fontWeight: 600, fontFamily: "'Satoshi', sans-serif",
    padding: '0 8px', minWidth: 42, cursor: 'pointer',
  },
  mediaCtrlSep: {
    width: 1, height: 18, background: 'rgba(255,255,255,0.15)', margin: '0 4px', flexShrink: 0,
  },
};
