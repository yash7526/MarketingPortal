import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/* ─── breakpoint helpers ────────────────────────────────────── */
const isMobile  = () => window.innerWidth <  768;
const isTablet  = () => window.innerWidth >= 768 && window.innerWidth < 1100;

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [searchQuery, setSearchQuery] = useState('');

  /* On mobile the sidebar starts hidden; on desktop starts expanded */
  const [collapsed, setCollapsed] = useState(() => isTablet());
  const [mobileOpen, setMobileOpen] = useState(false);

  /* Keep collapsed state in sync when window is resized */
  useEffect(() => {
    const onResize = () => {
      if (isMobile())       { setMobileOpen(false); setCollapsed(false); }
      else if (isTablet())  { setCollapsed(true);   setMobileOpen(false); }
      else                  { setCollapsed(false);  setMobileOpen(false); }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const isAssets  = location.pathname.includes('/admin/assets');
  const isFolders = location.pathname.includes('/admin/folders');
  const isUsers   = location.pathname.includes('/admin/users');
  const isDash    = location.pathname.includes('/admin/dashboard');
  const pageTitle = isAssets ? 'Asset catalogue' : isFolders ? 'Folders' : isUsers ? 'Users & access' : 'Overview';

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      document.dispatchEvent(new CustomEvent('admin:search', { detail: searchQuery.trim() }));
    }
  };

  /* Sidebar width logic */
  const mobile         = isMobile();
  const sidebarVisible = mobile ? mobileOpen : true;
  const sidebarW       = collapsed && !mobile ? 64 : 236;
  const mainOffset     = mobile ? 0 : sidebarW;

  return (
    <div style={s.root}>
      {/* Mobile overlay */}
      {mobile && mobileOpen && (
        <div style={s.overlay} onClick={() => setMobileOpen(false)} />
      )}

      {/* ── Sidebar ─────────────────────────────────────── */}
      <aside style={{
        ...s.sidebar,
        width: sidebarW,
        transform: mobile
          ? mobileOpen ? 'translateX(0)' : 'translateX(-100%)'
          : 'translateX(0)',
        transition: 'width 0.22s ease, transform 0.25s ease',
      }}>
        {/* Brand + collapse toggle */}
        <div style={s.brandRow}>
          {!collapsed && (
            <img src="/inverted-logo.png" alt="Inverted Energy" style={s.logo} />
          )}
          {collapsed && !mobile && (
            <div style={s.collapsedLogoWrap}>
              <img src="/inverted-logo.png" alt="IE" style={s.logoCollapsed} />
            </div>
          )}
          {/* Toggle button — hidden on mobile (close via overlay) */}
          {!mobile && (
            <button
              style={{ ...s.collapseBtn, marginLeft: collapsed ? 'auto' : 'auto' }}
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <CollapseIcon collapsed={collapsed} />
            </button>
          )}
        </div>

        {!collapsed && <p style={s.eyebrowLabel}>ADMINISTRATION</p>}

        <nav style={{ flex: 1 }}>
          <SideLink to="/admin/dashboard" collapsed={collapsed} label="Overview" onClick={() => setMobileOpen(false)}>
            <OverviewIcon />
          </SideLink>
          <SideLink to="/admin/assets" collapsed={collapsed} label="Asset catalogue" onClick={() => setMobileOpen(false)}>
            <FolderIcon />
          </SideLink>
          <SideLink to="/admin/folders" collapsed={collapsed} label="Folders" onClick={() => setMobileOpen(false)}>
            <FoldersIcon />
          </SideLink>
          <SideLink to="/admin/users" collapsed={collapsed} label="Users & access" onClick={() => setMobileOpen(false)}>
            <UsersIcon />
          </SideLink>
        </nav>

        <div style={{ ...s.sideBottom, justifyContent: collapsed && !mobile ? 'center' : undefined }}>
          <button
            style={{
              ...s.bottomBtn,
              justifyContent: collapsed && !mobile ? 'center' : undefined,
              padding: collapsed && !mobile ? '10px 0' : '10px',
            }}
            onClick={handleLogout}
            title="Sign out"
          >
            <LogoutIcon />
            {(!collapsed || mobile) && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────── */}
      <div style={{ ...s.mainWrap, marginLeft: mainOffset, transition: 'margin-left 0.22s ease' }}>
        {/* Topbar */}
        <header style={s.topbar}>
          {/* Hamburger — mobile only */}
          {mobile && (
            <button style={s.menuBtn} onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <HamburgerIcon />
            </button>
          )}

          <div style={s.topbarLeft}>
            <p style={s.eyebrow}>INVERTED ENERGY</p>
            <h1 style={s.pageTitle}>{pageTitle}</h1>
          </div>

          <div style={s.topbarRight}>
            {(isAssets || isFolders || isUsers) && (
              <div style={s.searchWrap}>
                <SearchIcon />
                <input
                  style={s.searchInput}
                  placeholder={isAssets ? 'Search assets…' : isFolders ? 'Search folders…' : 'Search users…'}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    document.dispatchEvent(new CustomEvent('admin:search', { detail: e.target.value }));
                  }}
                  onKeyDown={handleSearch}
                />
                {searchQuery && (
                  <button style={s.clearBtn} onClick={() => {
                    setSearchQuery('');
                    document.dispatchEvent(new CustomEvent('admin:search', { detail: '' }));
                  }}>×</button>
                )}
              </div>
            )}

            {(isAssets || isDash) && (
              <button
                style={s.primaryBtn}
                onClick={() => {
                  // The upload modal only exists on the Assets page — from
                  // the Dashboard, navigate there and ask it to open once mounted.
                  if (isDash) navigate('/admin/assets', { state: { openAdd: true } });
                  else document.dispatchEvent(new CustomEvent('admin:openAddAsset'));
                }}
              >
                <PlusIcon />
                <span className="hide-mobile">Add asset</span>
              </button>
            )}
            {isUsers && (
              <button
                style={s.primaryBtn}
                onClick={() => document.dispatchEvent(new CustomEvent('admin:openAddUser'))}
              >
                <UserPlusIcon />
                <span className="hide-mobile">Add user</span>
              </button>
            )}
          </div>
        </header>

        <div style={s.content}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

/* ── Sidebar nav link ───────────────────────────────────────── */
function SideLink({ to, children, collapsed, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={collapsed ? label : undefined}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: collapsed ? 0 : 11,
        justifyContent: collapsed ? 'center' : undefined,
        color: isActive ? '#1b3a62' : '#657483',
        textDecoration: 'none',
        padding: collapsed ? '11px 0' : '11px 10px',
        margin: '2px 0',
        borderRadius: 8,
        fontSize: 13,
        fontWeight: isActive ? 600 : 500,
        background: isActive ? '#eaf0f7' : 'transparent',
        transition: 'background 0.15s, color 0.15s',
        userSelect: 'none',
        overflow: 'hidden',
        whiteSpace: 'nowrap',
      })}
    >
      {children}
      {!collapsed && <span>{label}</span>}
    </NavLink>
  );
}

/* ── Icons ──────────────────────────────────────────────────── */
const Ico = ({ d, extra }) => (
  <svg width={17} height={17} fill="none" stroke="currentColor" strokeWidth={1.8}
    viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d={d} />
    {extra && <path d={extra} />}
  </svg>
);

const OverviewIcon  = () => <Ico d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />;
const FolderIcon    = () => <Ico d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />;
const FoldersIcon   = () => <Ico d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2z" extra="M3 7h18" />;
const UsersIcon     = () => <Ico d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" extra="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />;
const LogoutIcon    = () => <Ico d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />;
const SearchIcon    = () => (
  <svg width={15} height={15} fill="none" stroke="#9198a2" strokeWidth={2} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" strokeLinecap="round" />
  </svg>
);
const PlusIcon      = () => (
  <svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24" strokeLinecap="round">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const UserPlusIcon  = () => (
  <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM22 11v6M19 14h6" />
  </svg>
);
const HamburgerIcon = () => (
  <svg width={20} height={20} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round">
    <path d="M3 12h18M3 6h18M3 18h18" />
  </svg>
);
const CollapseIcon = ({ collapsed }) => (
  <svg width={15} height={15} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">
    {collapsed
      ? <path d="M13 17l5-5-5-5M6 17l5-5-5-5" />
      : <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5" />}
  </svg>
);

/* ── Styles ─────────────────────────────────────────────────── */
const s = {
  root: { display: 'flex', minHeight: '100vh', background: '#f7f9fb' },
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
    zIndex: 49, cursor: 'pointer',
  },
  sidebar: {
    position: 'fixed', inset: '0 auto 0 0',
    background: '#fff', borderRight: '1px solid #e5e9ed',
    padding: '20px 10px 18px',
    display: 'flex', flexDirection: 'column',
    zIndex: 50, overflowX: 'hidden', overflowY: 'auto',
    userSelect: 'none',
  },
  brandRow: {
    display: 'flex', alignItems: 'center',
    marginBottom: 26, padding: '0 4px',
    minHeight: 36, gap: 8,
  },
  logo: { height: 30, width: 'auto', flex: 1, objectFit: 'contain', objectPosition: 'left' },
  collapsedLogoWrap: { display: 'flex', justifyContent: 'center', flex: 1 },
  logoCollapsed: { height: 28, width: 28, objectFit: 'contain' },
  collapseBtn: {
    border: '1px solid #e5e9ed', background: '#fff',
    borderRadius: 6, width: 26, height: 26, flexShrink: 0,
    display: 'grid', placeItems: 'center', cursor: 'pointer',
    color: '#8a929d', padding: 0,
    transition: 'background 0.15s',
  },
  eyebrowLabel: {
    font: "600 9.5px 'Courier New', monospace",
    letterSpacing: '0.1em', color: '#b0b8c1',
    margin: '0 10px 8px', textTransform: 'uppercase',
    whiteSpace: 'nowrap',
  },
  sideBottom: {
    marginTop: 'auto', borderTop: '1px solid #e5e9ed', paddingTop: 12,
    display: 'flex', flexDirection: 'column',
  },
  bottomBtn: {
    display: 'flex', alignItems: 'center', gap: 10,
    color: '#637180', background: 'none', border: 0,
    font: "500 13px 'Satoshi', sans-serif",
    cursor: 'pointer', borderRadius: 8, width: '100%',
    whiteSpace: 'nowrap', overflow: 'hidden',
  },
  mainWrap: { flex: 1, minHeight: '100vh', display: 'flex', flexDirection: 'column' },
  topbar: {
    background: '#fff', borderBottom: '1px solid #e5e9ed',
    padding: '14px 28px', minHeight: 72,
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    gap: 16, position: 'sticky', top: 0, zIndex: 40,
    flexWrap: 'wrap',
  },
  menuBtn: {
    border: 0, background: 'transparent', cursor: 'pointer',
    padding: 6, display: 'grid', placeItems: 'center',
    color: '#24303a', borderRadius: 8, flexShrink: 0,
  },
  topbarLeft: { display: 'flex', flexDirection: 'column' },
  eyebrow: {
    font: "600 9.5px 'Courier New', monospace",
    letterSpacing: '0.1em', color: '#9198a2', margin: '0 0 3px', textTransform: 'uppercase',
  },
  pageTitle: { fontSize: 20, letterSpacing: -0.7, margin: 0, fontWeight: 600 },
  topbarRight: {
    display: 'flex', gap: 10, alignItems: 'center',
    flexWrap: 'wrap', marginLeft: 'auto',
  },
  searchWrap: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: '#f7f9fb', border: '1px solid #e5e9ed',
    borderRadius: 9, padding: '7px 12px',
    minWidth: 180, maxWidth: 280, flex: 1,
  },
  searchInput: {
    border: 0, outline: 0, background: 'transparent',
    font: "13px 'Satoshi', sans-serif", color: '#24303a',
    width: '100%', minWidth: 80,
  },
  clearBtn: {
    border: 0, background: 'none', cursor: 'pointer',
    color: '#9aa4ae', fontSize: 18, lineHeight: 1, padding: 0, flexShrink: 0,
  },
  primaryBtn: {
    background: '#1b3a62', color: '#fff', border: 0,
    borderRadius: 8, padding: '9px 14px',
    font: "600 13px 'Satoshi', sans-serif",
    cursor: 'pointer', display: 'inline-flex', gap: 7, alignItems: 'center',
    whiteSpace: 'nowrap', flexShrink: 0,
  },
  content: {
    flex: 1,
    padding: '28px 28px',
    width: '100%',
    maxWidth: 1300,
    boxSizing: 'border-box',
  },
};
