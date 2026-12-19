import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import RoleSwitcherBar from '../components/auth/RoleSwitcherBar';
import NotificationBell from '../components/notifications/NotificationBell';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../data/demoUsers';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/routes';
import logoUrl from '/icons/favicon.svg';
import './DashboardLayout.css';

export default function DashboardLayout({ portalTitle, navItems }) {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState(null);
  const [resetNotice, setResetNotice] = useState('');

  const mobileOpen = openForPath === pathname;
  const homeRoute = ROLE_HOME_ROUTES[currentUser?.role] || ROUTES.HOME;
  const items = navItems || [{ label: 'Dashboard Overview', to: homeRoute, icon: LayoutDashboard, end: true }];

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME);
  }

  return (
    <div className="dash-shell">
      <a className="skip-link" href="#dash-main">
        Skip to dashboard content
      </a>

      {mobileOpen && (
        <div
          className="dash-backdrop"
          aria-hidden="true"
          onClick={() => setOpenForPath(null)}
        />
      )}

      <aside
        className={`dash-sidebar ${mobileOpen ? 'dash-sidebar--mobile-open' : ''}`.trim()}
        aria-label={`${portalTitle} sidebar`}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to={homeRoute} className="dash-sidebar__brand">
            <img src={logoUrl} alt="" width={32} height={32} aria-hidden="true" />
            <span>AZ PRIMARY DRILL</span>
          </Link>
          {mobileOpen && (
            <button
              type="button"
              className="dash-mobile-btn"
              aria-label="Close sidebar"
              onClick={() => setOpenForPath(null)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>

        <nav className="dash-sidebar__nav">
          {items.map((item) => {
            const Icon = item.icon || LayoutDashboard;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `dash-sidebar__link ${isActive ? 'dash-sidebar__link--active' : ''}`.trim()
                }
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="dash-sidebar__footer">
          <Link to={ROUTES.HOME} className="dash-sidebar__link">
            <Home size={18} aria-hidden="true" />
            <span>Public Website</span>
          </Link>
          <Button variant="outline" size="sm" fullWidth onClick={handleLogout}>
            <LogOut size={15} aria-hidden="true" />
            Sign Out
          </Button>
        </div>
      </aside>

      <div className="dash-content-wrap">
        <header className="dash-topbar">
          <div className="dash-topbar__left">
            <button
              type="button"
              className="dash-mobile-btn"
              aria-label="Open sidebar navigation"
              onClick={() => setOpenForPath(pathname)}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 'var(--text-base)' }}>
                {portalTitle}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexShrink: 0 }}>
            <NotificationBell />
            <Badge variant="primary">{ROLE_LABELS[currentUser?.role]}</Badge>
            <span className="hide-on-xs" style={{ fontSize: 'var(--text-sm)', fontWeight: 700 }}>{currentUser?.name}</span>
          </div>
        </header>

        <main id="dash-main" className="dash-main">
          <RoleSwitcherBar
            onResetComplete={() =>
              setResetNotice('Demo accounts and browser storage have been restored to defaults.')
            }
          />
          {resetNotice && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="success" title="Demo Data Reset">
                {resetNotice}
              </Alert>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
