import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { USER_ROLES } from './data/demoUsers';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import StudentLayout from './layouts/StudentLayout';

// Role-specific login pages (outside the shared PublicLayout navbar)
import AdminLoginPage from './pages/auth/AdminLoginPage';
import StudentLoginPage from './pages/auth/StudentLoginPage';
import TeacherLoginPage from './pages/auth/TeacherLoginPage';
import TeacherRegisterPage from './pages/auth/TeacherRegisterPage';

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import TeacherApplicationsPage from './pages/admin/TeacherApplicationsPage';

// Parent page
import ParentPortalEntry from './pages/parent/ParentPortalEntry';

// Public pages
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import NotFoundPage from './pages/public/NotFoundPage';
import RegisterPage from './pages/public/RegisterPage';

// Student pages
import StudentAchievementsPage from './pages/student/StudentAchievementsPage';
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import StudentProfilePage from './pages/student/StudentProfilePage';

// Teacher page
import TeacherPortalEntry from './pages/teacher/TeacherPortalEntry';

import { ROUTES } from './utils/routes';

const ADMIN_NAV = [
  { label: 'Dashboard', to: ROUTES.ADMIN_DASHBOARD, end: true },
  { label: 'Teacher Applications', to: ROUTES.ADMIN_APPLICATIONS },
];

export default function App() {
  return (
    <Routes>
      {/* ── Role-specific login/register pages (use full-screen layout) ──────── */}
      <Route path={ROUTES.STUDENT_LOGIN} element={<StudentLoginPage />} />
      <Route path={ROUTES.TEACHER_LOGIN} element={<TeacherLoginPage />} />
      <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />
      <Route path={ROUTES.TEACHER_REGISTER} element={<TeacherRegisterPage />} />

      {/* ── Public website (shared navbar + footer) ──────────────────────────── */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<LandingPage />} />
        <Route path={ROUTES.ABOUT} element={<AboutPage />} />
        <Route path={ROUTES.FEATURES} element={<FeaturesPage />} />
        <Route path={ROUTES.HOW_IT_WORKS} element={<HowItWorksPage />} />
        <Route path={ROUTES.CONTACT} element={<ContactPage />} />
        {/* Legacy /login — now a portal-chooser redirect page */}
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* ── Student workspace ────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]} />}>
        <Route element={<StudentLayout />}>
          <Route path={ROUTES.STUDENT_DASHBOARD} element={<StudentDashboardPage />} />
          <Route path={ROUTES.STUDENT_ACHIEVEMENTS} element={<StudentAchievementsPage />} />
          <Route path={ROUTES.STUDENT_PROFILE} element={<StudentProfilePage />} />
        </Route>
      </Route>

      {/* ── Parent workspace ─────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.PARENT]} />}>
        <Route element={<DashboardLayout portalTitle="Parent Monitoring Portal" />}>
          <Route path={ROUTES.PARENT_DASHBOARD} element={<ParentPortalEntry />} />
        </Route>
      </Route>

      {/* ── Teacher workspace (requires approved status) ─────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.TEACHER]} />}>
        <Route element={<DashboardLayout portalTitle="Teacher Workspace" />}>
          <Route path={ROUTES.TEACHER_DASHBOARD} element={<TeacherPortalEntry />} />
        </Route>
      </Route>

      {/* ── Admin workspace ──────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout portalTitle="Administrator Console" navItems={ADMIN_NAV} />}>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
          <Route path={ROUTES.ADMIN_APPLICATIONS} element={<TeacherApplicationsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
