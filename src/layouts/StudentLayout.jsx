import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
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
  UserCheck,
} from 'lucide-react';
import RoleSwitcherBar from '../components/auth/RoleSwitcherBar';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/routes';
import logoUrl from '/icons/favicon.svg';
import './StudentLayout.css';

export default function StudentLayout() {
  const { currentUser, logout, dataVersion } = useAuth();
  const navigate = useNavigate();
  const [resetNotice, setResetNotice] = useState('');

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
            <img src={logoUrl} alt="" width={36} height={36} aria-hidden="true" />
            <span>AZ PRIMARY DRILL</span>
            {currentUser?.className && <Badge variant="accent">{currentUser.className}</Badge>}
          </Link>

          <nav className="student-nav" aria-label="Student navigation">
            <NavLink
              to={ROUTES.STUDENT_DASHBOARD}
              end
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <Home size={16} aria-hidden="true" />
              Home
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_CLASSES}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <BookOpen size={16} aria-hidden="true" />
              Learn
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_EXAMS}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <FileCheck2 size={16} aria-hidden="true" />
              My Exams
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_ASSIGNMENTS}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <ClipboardList size={16} aria-hidden="true" />
              Assignments
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_SCHEDULE}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <CalendarDays size={16} aria-hidden="true" />
              Schedule
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_MATERIALS}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <FolderOpen size={16} aria-hidden="true" />
              Materials
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_ATTENDANCE}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <CalendarCheck2 size={16} aria-hidden="true" />
              Attendance
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_HISTORY}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <History size={16} aria-hidden="true" />
              My Results
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_ACHIEVEMENTS}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <Award size={16} aria-hidden="true" />
              Achievements
            </NavLink>
            <NavLink
              to={ROUTES.STUDENT_PROFILE}
              className={({ isActive }) =>
                `student-nav__link ${isActive ? 'student-nav__link--active' : ''}`.trim()
              }
            >
              <UserCheck size={16} aria-hidden="true" />
              My Profile
            </NavLink>
          </nav>

          <div className="student-user-actions">
            <span style={{ fontWeight: 700, fontSize: 'var(--text-sm)' }}>
              Hi, {currentUser?.name?.split(' ')[0]}!
            </span>
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              Sign Out
            </Button>
          </div>
        </div>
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
