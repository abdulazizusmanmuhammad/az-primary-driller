import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { USER_ROLES } from './data/demoUsers';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import StudentLayout from './layouts/StudentLayout';
import AdminPortalEntry from './pages/admin/AdminPortalEntry';
import ParentPortalEntry from './pages/parent/ParentPortalEntry';
import AboutPage from './pages/public/AboutPage';
import ContactPage from './pages/public/ContactPage';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import NotFoundPage from './pages/public/NotFoundPage';
import RegisterPage from './pages/public/RegisterPage';
import StudentAchievementsPage from './pages/student/StudentAchievementsPage';
import StudentDashboardPage from './pages/student/StudentDashboardPage';
import StudentProfilePage from './pages/student/StudentProfilePage';
import TeacherPortalEntry from './pages/teacher/TeacherPortalEntry';
import { ROUTES } from './utils/routes';

export default function App() {
  return (
    <Routes>
      {/* Public Website */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<LandingPage />} />
        <Route path={ROUTES.ABOUT} element={<AboutPage />} />
        <Route path={ROUTES.FEATURES} element={<FeaturesPage />} />
        <Route path={ROUTES.HOW_IT_WORKS} element={<HowItWorksPage />} />
        <Route path={ROUTES.CONTACT} element={<ContactPage />} />
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Role-Protected Student Workspace */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]} />}>
        <Route element={<StudentLayout />}>
          <Route path={ROUTES.STUDENT_DASHBOARD} element={<StudentDashboardPage />} />
          <Route path={ROUTES.STUDENT_ACHIEVEMENTS} element={<StudentAchievementsPage />} />
          <Route path={ROUTES.STUDENT_PROFILE} element={<StudentProfilePage />} />
        </Route>
      </Route>

      {/* Role-Protected Parent Workspace */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.PARENT]} />}>
        <Route element={<DashboardLayout portalTitle="Parent Monitoring Portal" />}>
          <Route path={ROUTES.PARENT_DASHBOARD} element={<ParentPortalEntry />} />
        </Route>
      </Route>

      {/* Role-Protected Teacher Workspace */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.TEACHER]} />}>
        <Route element={<DashboardLayout portalTitle="Teacher Workspace" />}>
          <Route path={ROUTES.TEACHER_DASHBOARD} element={<TeacherPortalEntry />} />
        </Route>
      </Route>

      {/* Role-Protected Administrator Workspace */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout portalTitle="Administrator Console" />}>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminPortalEntry />} />
        </Route>
      </Route>
    </Routes>
  );
}
