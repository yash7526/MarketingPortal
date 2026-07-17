import { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const initials = (name) =>
  (name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'IE';

export default function UserLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // NavLink's built-in isActive only compares pathname, so every category
  // link (all pointing at /user/library, differing only by ?category=)
  // would light up together. Compute the active one explicitly instead.
  const activeCategory = location.pathname === '/user/library'
    ? new URLSearchParams(location.search).get('category') || ''
    : null;
  const onPlainLibrary = location.pathname === '/user/library' && !activeCategory;

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const categories = [
    { icon: <PlayIcon />,        label: 'Videos',           cat: 'Videos' },
    { icon: <PhotoIcon />,       label: 'Photos',           cat: 'Photos' },
    { icon: <FileTextIcon />,    label: 'Collaterals',      cat: 'Collaterals' },
    { icon: <PaletteIcon />,     label: 'Brand assets',     cat: 'Brand assets' },
    { icon: <PresentIcon />,     label: 'Presentations',    cat: 'Presentations' },
    { icon: <ShareIcon />,       label: 'Social media',     cat: 'Social media' },
    { icon: <BuildingIcon />,    label: 'Factory & events', cat: 'Factory & events' },
    { icon: <ZapIcon />,         label: 'Product assets',   cat: 'Product assets' },
  ];

  return (
    <div style={s.root}>
      {sidebarOpen && <div className="user-overlay" style={s.overlay} onClick={() => setSidebarOpen(false)} />}

      <aside className={`user-sidebar${sidebarOpen ? ' open' : ''}`} style={s.sidebar}>
        {/* Logo */}
        <div style={s.brand}>
          <img src="/inverted-logo.png" alt="Inverted Energy" style={s.brandLogo} />
        </div>

        <nav style={{ flex: 1, overflowY: 'auto' }}>
          <p style={s.navLabel}>WORKSPACE</p>
          <SideNavLink to="/user/home" end onClick={() => setSidebarOpen(false)}>
            <HomeIcon /> <span>Home</span>
          </SideNavLink>
          <SideNavLink to="/user/library" onClick={() => setSidebarOpen(false)} forceActive={onPlainLibrary}>
            <FolderIcon /> <span>Asset library</span>
          </SideNavLink>

          {/* Saved assets / Downloads / Notifications are not yet backed by
              real data (see /user/saved etc.) — left out of navigation until
              they're wired up, rather than promoting dead-end pages. */}

          <p style={s.navLabel}>CATEGORIES</p>
          {categories.map((c) => (
            <SideNavLink
              key={c.cat}
              to={`/user/library?category=${encodeURIComponent(c.cat)}`}
              onClick={() => setSidebarOpen(false)}
              forceActive={activeCategory === c.cat}
            >
              <span style={{ fontSize: 14, minWidth: 18, lineHeight: 1 }}>{c.icon}</span>
              <span>{c.label}</span>
            </SideNavLink>
          ))}
        </nav>

        <div style={s.sideBottom}>
          <SideNavLink to="/user/profile" onClick={() => setSidebarOpen(false)}>
            <span style={s.avatarTiny}>{initials(user?.name)}</span>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name || 'My Profile'}
            </span>
          </SideNavLink>
          <button style={s.logoutBtn} onClick={handleLogout}>
            <LogoutIcon /> <span>Log out</span>
          </button>
        </div>
      </aside>

      <main className="user-main" style={s.main}>
        <header className="user-topbar" style={s.topbar}>
          <button className="user-mobile-menu-btn" style={s.mobileMenuBtn} onClick={() => setSidebarOpen(true)} aria-label="Menu">
            <svg width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M3 12h18M3 6h18M3 18h18" strokeLinecap="round" />
            </svg>
          </button>
          <div style={s.globalSearch}>
            <svg width={17} height={17} fill="none" stroke="#9198a2" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
            </svg>
            <input
              style={s.searchInput}
              placeholder="Search anything — assets, campaigns, products..."
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.target.value.trim()) {
                  navigate(`/user/library?q=${encodeURIComponent(e.target.value.trim())}`);
                  e.target.value = '';
                }
              }}
            />
            <kbd className="user-topbar-kbd" style={s.kbd}>⌘ K</kbd>
          </div>
          <button style={s.helpBtn} aria-label="Help">
            <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx={12} cy={12} r={10} />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" strokeLinecap="round" />
            </svg>
          </button>
          <NavLink to="/user/profile" style={s.topAvatar} aria-label="Profile">
            {initials(user?.name)}
          </NavLink>
        </header>

        <div className="user-page-wrap" style={s.pageWrap}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

/**
 * Styled NavLink that handles active state without text selection issues.
 * `forceActive`, when passed, overrides react-router's own isActive check —
 * needed for /user/library links, which all share a pathname and differ
 * only by ?category=, a distinction NavLink doesn't consider by default.
 */
function SideNavLink({ to, children, end, onClick, forceActive }) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      style={({ isActive }) => ({
        ...s.navItem,
        ...((forceActive ?? isActive) ? s.navActive : {}),
      })}
    >
      {children}
    </NavLink>
  );
}

/* ── Icons ─────────────────────────────────────────────────── */
const icon = (d, extra = '') => (
  <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24"
    strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d={d} />
    {extra && <path d={extra} />}
  </svg>
);
const HomeIcon     = () => icon('M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z');
const FolderIcon   = () => icon('M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z');
const BookmarkIcon = () => icon('M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z');
const DownloadIcon = () => icon('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3');
const BellIcon     = () => icon('M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9', 'M13.73 21a2 2 0 0 1-3.46 0');
const LogoutIcon   = () => icon('M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9');
const PlayIcon     = () => <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polygon points="5 3 19 12 5 21 5 3" /></svg>;
const PhotoIcon    = () => icon('M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z');
const FileTextIcon = () => icon('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6M16 13H8M16 17H8M10 9H8');
const PaletteIcon  = () => icon('M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5 3.87 4 4 0 0 0-5.9-4.43L5 10a10 10 0 0 0 7 2');
const PresentIcon  = () => icon('M2 3h20v14H2zM8 21h8M12 17v4');
const ShareIcon    = () => icon('M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13');
const BuildingIcon = () => icon('M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 'M9 22V12h6v10');
const ZapIcon      = () => <svg width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.9} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></svg>;

const s = {
  root: { display: 'flex', minHeight: '100vh', background: '#f7f9fb' },
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 4,
  },
  sidebar: {
    width: 228,
    background: '#fff',
    borderRight: '1px solid #eaecef',
    height: '100vh',
    position: 'fixed',
    left: 0, top: 0,
    padding: '22px 12px 16px',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 5,
    overflowY: 'auto',
    userSelect: 'none',   /* prevent text selection on click */
  },
  brand: { height: 40, margin: '0 8px 26px', display: 'flex', alignItems: 'center' },
  brandLogo: { height: 32, width: 'auto', objectFit: 'contain', display: 'block' },
  navLabel: {
    font: "600 9.5px 'Courier New', monospace",
    color: '#b0b8c1',
    letterSpacing: '0.1em',
    margin: '20px 10px 6px',
    textTransform: 'uppercase',
  },
  navItem: {
    color: '#68717e',
    textDecoration: 'none',
    display: 'flex',
    gap: 11,
    alignItems: 'center',
    borderRadius: 8,
    minHeight: 38,
    padding: '0 10px',
    margin: '1px 0',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'background 0.15s, color 0.15s',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  },
  navActive: {
    color: '#1b3a62',
    background: '#eaf0f7',
    fontWeight: 600,
  },
  sideBottom: {
    marginTop: 'auto',
    paddingTop: 12,
    borderTop: '1px solid #eaecef',
    userSelect: 'none',
  },
  avatarTiny: {
    width: 26, height: 26, borderRadius: '50%',
    background: '#f0c363', color: '#282b2e',
    display: 'grid', placeItems: 'center',
    fontSize: 9, fontWeight: 700, flexShrink: 0,
    letterSpacing: 0,
  },
  logoutBtn: {
    color: '#68717e',
    background: 'none',
    border: 'none',
    display: 'flex',
    gap: 11,
    alignItems: 'center',
    borderRadius: 8,
    minHeight: 38,
    padding: '0 10px',
    margin: '1px 0',
    width: '100%',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: "'Satoshi', sans-serif",
    userSelect: 'none',
  },
  main: { minHeight: '100vh', flex: 1, display: 'flex', flexDirection: 'column' },
  topbar: {
    height: 76,
    background: 'rgba(255,255,255,0.95)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid #eaecef',
    position: 'sticky',
    top: 0,
    zIndex: 3,
    display: 'flex',
    alignItems: 'center',
    padding: '0 40px',
    gap: 16,
  },
  mobileMenuBtn: {
    border: 0, background: 'transparent', cursor: 'pointer', padding: 4,
  },
  globalSearch: {
    height: 40,
    maxWidth: 500,
    width: '100%',
    border: '1px solid #e5e9ed',
    background: '#fff',
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    padding: '0 12px',
    gap: 9,
  },
  searchInput: {
    border: 0, outline: 0, width: '100%',
    font: "13px 'Satoshi', sans-serif",
    color: '#1f2937', background: 'transparent',
  },
  kbd: {
    background: '#f4f5f6', borderRadius: 5, padding: '3px 6px',
    color: '#9198a2', font: "10px 'Courier New', monospace", whiteSpace: 'nowrap',
  },
  helpBtn: {
    marginLeft: 'auto', border: 0, background: 'transparent',
    display: 'grid', placeItems: 'center', cursor: 'pointer', color: '#9198a2',
    padding: 6, borderRadius: 8,
  },
  topAvatar: {
    width: 34, height: 34, borderRadius: '50%',
    background: '#1b3a62', color: '#fff',
    display: 'grid', placeItems: 'center',
    fontSize: 11, fontWeight: 700,
    textDecoration: 'none', flexShrink: 0,
    userSelect: 'none',
  },
  pageWrap: {
    flex: 1,
    maxWidth: 1440,
    padding: '48px 44px 70px',
    margin: 'auto',
    width: '100%',
  },
};
