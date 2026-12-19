import { Navigate, Route, Routes } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileCheck2,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  StickyNote,
  TrendingUp,
  UserCheck,
  UserCog,
  Users,
  Video,
} from 'lucide-react';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { USER_ROLES } from './data/demoUsers';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import StudentLayout from './layouts/StudentLayout';

// Role-specific login pages (outside the shared PublicLayout navbar)
import AdminLoginPage from './pages/auth/AdminLoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ParentLoginPage from './pages/auth/ParentLoginPage';
import ParentRegisterPage from './pages/auth/ParentRegisterPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import StudentLoginPage from './pages/auth/StudentLoginPage';
import TeacherLoginPage from './pages/auth/TeacherLoginPage';
import TeacherRegisterPage from './pages/auth/TeacherRegisterPage';

// Admin pages
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminUserManagement from './pages/admin/AdminUserManagement';
import AdminTeacherManagement from './pages/admin/AdminTeacherManagement';
import AdminCurriculumManagement from './pages/admin/AdminCurriculumManagement';
import AdminLearningPage from './pages/admin/AdminLearningPage';
import AdminQuestionBank from './pages/admin/AdminQuestionBank';
import AdminQuestionForm from './pages/admin/AdminQuestionForm';
import AdminExaminationManagement from './pages/admin/AdminExaminationManagement';
import AdminExaminationForm from './pages/admin/AdminExaminationForm';
import AdminReports from './pages/admin/AdminReports';
import AdminNotesPage from './pages/admin/AdminNotesPage';
import TeacherApplicationsPage from './pages/admin/TeacherApplicationsPage';
import CreateAdminPage from './pages/admin/CreateAdminPage';

// Parent page
import ParentChildProfilePage from './pages/parent/ParentChildProfilePage';
import ParentChildrenPage from './pages/parent/ParentChildrenPage';
import ParentPortalEntry from './pages/parent/ParentPortalEntry';
import ParentProfilePage from './pages/parent/ParentProfilePage';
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
import StudentSubjectsOverviewPage from './pages/student/StudentSubjectsOverviewPage';
import StudentSubjectDetailPage from './pages/student/StudentSubjectDetailPage';
import StudentTopicDetailPage from './pages/student/StudentTopicDetailPage';
import StudentLiveClassesPage from './pages/student/StudentLiveClassesPage';
import StudentLearningResultsPage from './pages/student/StudentLearningResultsPage';
import StudentLearningResultPage from './pages/student/LearningResultPage';
import LearningTestPage from './pages/student/LearningTestPage';
import TopicSelectionPage from './pages/student/TopicSelectionPage';
import StudentPracticePage from './pages/student/StudentPracticePage';
import StudentChallengePage from './pages/student/StudentChallengePage';
import StudentExamPage from './pages/student/StudentExamPage';
import StudentExamsPage from './pages/student/StudentExamsPage';
import StudentResultsPage from './pages/student/StudentResultsPage';
import StudentHistoryPage from './pages/student/StudentHistoryPage';
import StudentAssignmentsPage from './pages/student/StudentAssignmentsPage';
import StudentAssignmentDetailPage from './pages/student/StudentAssignmentDetailPage';
import StudentSchedulePage from './pages/student/StudentSchedulePage';
import StudentMaterialsPage from './pages/student/StudentMaterialsPage';
import StudentAttendancePage from './pages/student/StudentAttendancePage';
import StudentNotesPage from './pages/student/StudentNotesPage';
import StudentNoteDetailPage from './pages/student/StudentNoteDetailPage';

// Teacher pages
import TeacherOverviewPage from './pages/teacher/TeacherOverviewPage';
import TeacherLearningPage from './pages/teacher/TeacherLearningPage';
import TeacherClassesPage from './pages/teacher/TeacherClassesPage';
import TeacherAssignmentsPage from './pages/teacher/TeacherAssignmentsPage';
import TeacherAssignmentDetailPage from './pages/teacher/TeacherAssignmentDetailPage';
import TeacherSubmissionsPage from './pages/teacher/TeacherSubmissionsPage';
import TeacherLiveClassesPage from './pages/teacher/TeacherLiveClassesPage';
import TeacherSchedulePage from './pages/teacher/TeacherSchedulePage';
import TeacherAttendancePage from './pages/teacher/TeacherAttendancePage';
import TeacherMaterialsPage from './pages/teacher/TeacherMaterialsPage';
import TeacherNotesPage from './pages/teacher/TeacherNotesPage';
import TeacherPerformancePage from './pages/teacher/TeacherPerformancePage';
import TeacherMessagesPage from './pages/teacher/TeacherMessagesPage';
import TeacherProfilePage from './pages/teacher/TeacherProfilePage';

import { ROUTES } from './utils/routes';

const TEACHER_NAV = [
  { label: 'Overview', to: ROUTES.TEACHER_DASHBOARD, icon: LayoutDashboard, end: true },
  { label: 'Weekly Learning', to: ROUTES.TEACHER_LEARNING, icon: BookOpen },
  { label: 'My Classes', to: ROUTES.TEACHER_CLASSES, icon: GraduationCap },
  { label: 'Assignments', to: ROUTES.TEACHER_ASSIGNMENTS, icon: ClipboardList },
  { label: 'Student Submissions', to: ROUTES.TEACHER_SUBMISSIONS, icon: ClipboardCheck },
  { label: 'Live Classes', to: ROUTES.TEACHER_LIVE_CLASSES, icon: Video },
  { label: 'Class Schedule', to: ROUTES.TEACHER_SCHEDULE, icon: CalendarDays },
  { label: 'Attendance', to: ROUTES.TEACHER_ATTENDANCE, icon: CalendarCheck2 },
  { label: 'Learning Materials', to: ROUTES.TEACHER_MATERIALS, icon: FolderOpen },
  { label: 'Teacher Notes', to: ROUTES.TEACHER_NOTES, icon: StickyNote },
  { label: 'Student Performance', to: ROUTES.TEACHER_PERFORMANCE, icon: TrendingUp },
  { label: 'Messages', to: ROUTES.TEACHER_MESSAGES, icon: MessageSquare },
  { label: 'My Profile', to: ROUTES.TEACHER_PROFILE, icon: UserCheck },
];

const PARENT_NAV = [
  { label: 'Dashboard', to: ROUTES.PARENT_DASHBOARD, icon: LayoutDashboard, end: true },
  { label: 'My Children', to: ROUTES.PARENT_CHILDREN, icon: Users },
  { label: 'My Profile', to: ROUTES.PARENT_PROFILE, icon: UserCheck },
];

const ADMIN_NAV = [
  { label: 'Dashboard', to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard, end: true },
  { label: 'User Management', to: ROUTES.ADMIN_USERS, icon: Users },
  { label: 'Teacher Applications', to: ROUTES.ADMIN_TEACHERS, icon: UserCog },
  { label: 'Learning Studio', to: ROUTES.ADMIN_LEARNING, icon: BookOpen },
  { label: 'Curriculum', to: ROUTES.ADMIN_CURRICULUM, icon: BookOpen },
  { label: 'Question Bank', to: ROUTES.ADMIN_QUESTIONS, icon: HelpCircle },
  { label: 'Examinations', to: ROUTES.ADMIN_EXAMINATIONS, icon: FileCheck2 },
  { label: 'Teacher Notes', to: ROUTES.ADMIN_NOTES, icon: StickyNote },
  { label: 'Reports', to: ROUTES.ADMIN_REPORTS, icon: BarChart3 },
];

export default function App() {
  return (
    <Routes>
      {/* ── Role-specific login/register pages (use full-screen layout) ──────── */}
      <Route path={ROUTES.STUDENT_LOGIN} element={<StudentLoginPage />} />
      <Route path={ROUTES.PARENT_LOGIN} element={<ParentLoginPage />} />
      <Route path={ROUTES.TEACHER_LOGIN} element={<TeacherLoginPage />} />
      <Route path={ROUTES.ADMIN_LOGIN} element={<AdminLoginPage />} />
      <Route path={ROUTES.TEACHER_REGISTER} element={<TeacherRegisterPage />} />
      <Route path={ROUTES.PARENT_REGISTER} element={<ParentRegisterPage />} />

      {/* Forgot / reset password (public, no auth required) */}
      <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />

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
          <Route
            path={ROUTES.STUDENT_CLASSES}
            element={<Navigate to={ROUTES.STUDENT_SUBJECTS} replace />}
          />
          <Route path={ROUTES.STUDENT_SUBJECTS} element={<StudentSubjectsOverviewPage />} />
          <Route path={ROUTES.STUDENT_SUBJECT_DETAIL} element={<StudentSubjectDetailPage />} />
          <Route path={ROUTES.STUDENT_TOPICS} element={<TopicSelectionPage />} />
          <Route path={`${ROUTES.STUDENT_TOPICS}/:classId/:subjectId`} element={<TopicSelectionPage />} />
          <Route path={ROUTES.STUDENT_TOPIC_DETAIL} element={<StudentTopicDetailPage />} />
          <Route path={ROUTES.STUDENT_LEARNING_TEST} element={<LearningTestPage />} />
          <Route path={ROUTES.STUDENT_LEARNING_RESULTS} element={<StudentLearningResultsPage />} />
          <Route path={ROUTES.STUDENT_LEARNING_RESULT} element={<StudentLearningResultPage />} />
          <Route path={ROUTES.STUDENT_LIVE_CLASSES} element={<StudentLiveClassesPage />} />
          <Route path={ROUTES.STUDENT_EXAMS} element={<StudentExamsPage />} />
          <Route path={ROUTES.STUDENT_PRACTICE} element={<StudentPracticePage />} />
          <Route path={ROUTES.STUDENT_CHALLENGE} element={<StudentChallengePage />} />
          <Route path={ROUTES.STUDENT_EXAM} element={<StudentExamPage />} />
          <Route path={ROUTES.STUDENT_RESULTS} element={<StudentResultsPage />} />
          <Route path={ROUTES.STUDENT_HISTORY} element={<StudentHistoryPage />} />
          <Route path={ROUTES.STUDENT_ASSIGNMENTS} element={<StudentAssignmentsPage />} />
          <Route path={ROUTES.STUDENT_ASSIGNMENT_DETAIL} element={<StudentAssignmentDetailPage />} />
          <Route path={ROUTES.STUDENT_SCHEDULE} element={<StudentSchedulePage />} />
          <Route path={ROUTES.STUDENT_MATERIALS} element={<StudentMaterialsPage />} />
          <Route path={ROUTES.STUDENT_ATTENDANCE} element={<StudentAttendancePage />} />
          <Route path={ROUTES.STUDENT_NOTES} element={<StudentNotesPage />} />
          <Route path={ROUTES.STUDENT_NOTE_DETAIL} element={<StudentNoteDetailPage />} />
        </Route>
      </Route>

      {/* ── Parent workspace ─────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.PARENT]} />}>
        <Route element={<DashboardLayout portalTitle="Parent Monitoring Portal" navItems={PARENT_NAV} />}>
          <Route path={ROUTES.PARENT_DASHBOARD} element={<ParentPortalEntry />} />
          <Route path="/parent/dashboard" element={<ParentPortalEntry />} />
          <Route path={ROUTES.PARENT_CHILDREN} element={<ParentChildrenPage />} />
          <Route path={ROUTES.PARENT_CHILD_PROFILE} element={<ParentChildProfilePage />} />
          <Route path={ROUTES.PARENT_PROFILE} element={<ParentProfilePage />} />
        </Route>
      </Route>

      {/* ── Teacher workspace (requires approved status) ─────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.TEACHER]} />}>
        <Route element={<DashboardLayout portalTitle="Teacher Workspace" navItems={TEACHER_NAV} />}>
          <Route path={ROUTES.TEACHER_DASHBOARD} element={<TeacherOverviewPage />} />
          <Route path={ROUTES.TEACHER_LEARNING} element={<TeacherLearningPage />} />
          <Route path={ROUTES.TEACHER_CLASSES} element={<TeacherClassesPage />} />
          <Route path={ROUTES.TEACHER_ASSIGNMENTS} element={<TeacherAssignmentsPage />} />
          <Route path={ROUTES.TEACHER_ASSIGNMENT_DETAIL} element={<TeacherAssignmentDetailPage />} />
          <Route path={ROUTES.TEACHER_SUBMISSIONS} element={<TeacherSubmissionsPage />} />
          <Route path={ROUTES.TEACHER_LIVE_CLASSES} element={<TeacherLiveClassesPage />} />
          <Route path={ROUTES.TEACHER_SCHEDULE} element={<TeacherSchedulePage />} />
          <Route path={ROUTES.TEACHER_ATTENDANCE} element={<TeacherAttendancePage />} />
          <Route path={ROUTES.TEACHER_MATERIALS} element={<TeacherMaterialsPage />} />
          <Route path={ROUTES.TEACHER_NOTES} element={<TeacherNotesPage />} />
          <Route path={ROUTES.TEACHER_PERFORMANCE} element={<TeacherPerformancePage />} />
          <Route path={ROUTES.TEACHER_MESSAGES} element={<TeacherMessagesPage />} />
          <Route path={ROUTES.TEACHER_PROFILE} element={<TeacherProfilePage />} />
        </Route>
      </Route>

      {/* ── Admin workspace ──────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
        <Route element={<DashboardLayout portalTitle="Administrator Console" navItems={ADMIN_NAV} />}>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminOverviewPage />} />
          <Route path={ROUTES.ADMIN_LEARNING} element={<AdminLearningPage />} />
          <Route path={ROUTES.ADMIN_USERS} element={<AdminUserManagement />} />
          <Route path={ROUTES.ADMIN_TEACHERS} element={<AdminTeacherManagement />} />
          <Route path={ROUTES.ADMIN_CURRICULUM} element={<AdminCurriculumManagement />} />
          <Route path={ROUTES.ADMIN_QUESTIONS} element={<AdminQuestionBank />} />
          <Route path={ROUTES.ADMIN_QUESTION_DETAIL} element={<AdminQuestionForm />} />
          <Route path={ROUTES.ADMIN_EXAMINATIONS} element={<AdminExaminationManagement />} />
          <Route path={ROUTES.ADMIN_EXAMINATION_DETAIL} element={<AdminExaminationForm />} />
          <Route path={ROUTES.ADMIN_NOTES} element={<AdminNotesPage />} />
          <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReports />} />
          <Route path={ROUTES.ADMIN_APPLICATIONS} element={<TeacherApplicationsPage />} />
          <Route path="/admin/create-admin" element={<CreateAdminPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
