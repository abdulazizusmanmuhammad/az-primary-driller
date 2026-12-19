import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  FileCheck2,
  FolderOpen,
  History,
  Home,
  LogOut,
  Menu,
  StickyNote,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import RoleSwitcherBar from '../components/auth/RoleSwitcherBar';
import NotificationBell from '../components/notifications/NotificationBell';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/routes';
import logoUrl from '/icons/favicon.svg';
import './StudentLayout.css';

const STUDENT_NAV_ITEMS = [
  { label: 'Home', to: ROUTES.STUDENT_DASHBOARD, icon: Home, end: true, core: true },
  { label: 'Learn', to: ROUTES.STUDENT_SUBJECTS, icon: BookOpen, core: true },
  { label: 'Live Classes', to: ROUTES.STUDENT_LIVE_CLASSES, icon: Video, core: true },
  { label: 'My Exams', to: ROUTES.STUDENT_EXAMS, icon: FileCheck2, core: true },
  { label: 'Assignments', to: ROUTES.STUDENT_ASSIGNMENTS, icon: ClipboardList, core: true },
  { label: 'Schedule', to: ROUTES.STUDENT_SCHEDULE, icon: CalendarDays, core: false },
  { label: 'Materials', to: ROUTES.STUDENT_MATERIALS, icon: FolderOpen, core: false },
  { label: 'My Notes', to: ROUTES.STUDENT_NOTES, icon: StickyNote, core: true },
  { label: 'Attendance', to: ROUTES.STUDENT_ATTENDANCE, icon: CalendarCheck2, core: false },
  { label: 'My Results', to: ROUTES.STUDENT_LEARNING_RESULTS, icon: History, core: false },
  { label: 'Achievements', to: ROUTES.STUDENT_ACHIEVEMENTS, icon: Award, core: true },
  { label: 'My Profile', to: ROUTES.STUDENT_PROFILE, icon: UserCheck, core: true },
];

export default function StudentLayout() {
  const { currentUser, logout, dataVersion } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpenForPath, setMenuOpenForPath] = useState(null);
  const [resetNotice, setResetNotice] = useState('');

  const mobileMenuOpen = menuOpenForPath === pathname;
  const firstName = currentUser?.name?.split(' ')[0] || 'Scholar';
  const avatarInitial = firstName.charAt(0).toUpperCase();
  const isEarlyPrimary = currentUser?.classId === 'primary-1' || currentUser?.classId === 'primary-2';

  const visibleDesktopItems = isEarlyPrimary
    ? STUDENT_NAV_ITEMS.filter((item) => item.core)
    : STUDENT_NAV_ITEMS;

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME);
  }

  return (
    <div className="student-layout">
      <a className="skip-link" href="#student-main">
        Skip to student workspace
      </a>

      <header className="student-topbar">
        <div className="container student-topbar__inner">
          <Link to={ROUTES.STUDENT_DASHBOARD} className="student-brand">
            <img src={logoUrl} alt="" width={34} height={34} aria-hidden="true" />
            <span className="student-brand__text">AZ PRIMARY DRILL</span>
            {currentUser?.className && (
              <span className="student-brand__badge">
                <Badge variant="accent">{currentUser.className}</Badge>
              </span>
            )}
          </Link>

          <nav className="student-nav" aria-label="Student navigation">
            {visibleDesktopItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
                  }
                >
                  <Icon size={16} aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="student-user-actions">
            <NotificationBell />
            <Link to={ROUTES.STUDENT_PROFILE} className="student-avatar-chip" aria-label="View my profile">
              <span className="student-avatar-circle" aria-hidden="true">{avatarInitial}</span>
              <span className="student-avatar-chip__name">Hi, {firstName}!</span>
            </Link>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span className="hide-on-xs">Sign Out</span>
            </Button>
            <button
              type="button"
              className="student-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMenuOpenForPath(mobileMenuOpen ? null : pathname)}
            >
              {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="student-mobile-drawer" aria-label="Mobile student navigation">
            {STUDENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpenForPath(null)}
                  className={({ isActive }) =>
                    `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        )}
      </header>

      <main id="student-main" className="student-main">
        <div className="container">
          <RoleSwitcherBar
            onResetComplete={() =>
              setResetNotice('Demo users and browser storage have been reset to clean defaults.')
            }
          />
          {resetNotice && (
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <Alert variant="success" title="Demo Data Reset">
                {resetNotice}
              </Alert>
            </div>
          )}
          <Outlet key={dataVersion} />
        </div>
      </main>
    </div>
  );
}
