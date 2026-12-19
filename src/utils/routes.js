/**
 * Centralized route path constants for AZ Primary Drill.
 */
export const ROUTES = {
  // Public
  HOME: '/',
  ABOUT: '/about',
  FEATURES: '/features',
  HOW_IT_WORKS: '/how-it-works',
  CONTACT: '/contact',

  // Shared legacy login (kept for backward-compat redirect)
  LOGIN: '/login',
  REGISTER: '/register',

  // Role-specific login pages
  STUDENT_LOGIN: '/student/login',
  TEACHER_LOGIN: '/teacher/login',
  ADMIN_LOGIN: '/admin/login',

  // Teacher application
  TEACHER_REGISTER: '/teacher/register',
  PARENT_LOGIN: '/parent/login',
  PARENT_REGISTER: '/parent/register',

  // Forgot / reset password
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // Student workspace (dashboard is the index)
  STUDENT_DASHBOARD: '/student',
  STUDENT_CLASSES: '/student/classes',
  STUDENT_SUBJECTS: '/student/subjects',
  STUDENT_SUBJECT_DETAIL: '/student/subjects/:subjectId',
  STUDENT_TOPICS: '/student/topics',
  STUDENT_TOPIC_DETAIL: '/student/topics/:topicId',
  STUDENT_LEARNING_TEST: '/student/learning-tests/:kind/:testId',
  STUDENT_LEARNING_RESULTS: '/student/learning-results',
  STUDENT_LEARNING_RESULT: '/student/learning-results/:attemptId',
  STUDENT_LIVE_CLASSES: '/student/live-classes',
  STUDENT_ACHIEVEMENTS: '/student/achievements',
  STUDENT_PROFILE: '/student/profile',
  STUDENT_EXAMS: '/student/exams',

  // Parent workspace
  PARENT_DASHBOARD: '/parent',
  PARENT_CHILDREN: '/parent/children',
  PARENT_CHILD_PROFILE: '/parent/children/:studentId',
  PARENT_PROFILE: '/parent/profile',

  // Teacher workspace
  TEACHER_DASHBOARD: '/teacher',
  TEACHER_CLASSES: '/teacher/classes',
  TEACHER_ASSIGNMENTS: '/teacher/assignments',
  TEACHER_ASSIGNMENT_DETAIL: '/teacher/assignments/:assignmentId',
  TEACHER_SUBMISSIONS: '/teacher/submissions',
  TEACHER_LEARNING: '/teacher/learning',
  TEACHER_LIVE_CLASSES: '/teacher/live-classes',
  TEACHER_SCHEDULE: '/teacher/schedule',
  TEACHER_ATTENDANCE: '/teacher/attendance',
  TEACHER_MATERIALS: '/teacher/materials',
  TEACHER_NOTES: '/teacher/notes',
  TEACHER_PERFORMANCE: '/teacher/performance',
  TEACHER_MESSAGES: '/teacher/messages',
  TEACHER_PROFILE: '/teacher/profile',

  // Student classroom tools
  STUDENT_ASSIGNMENTS: '/student/assignments',
  STUDENT_ASSIGNMENT_DETAIL: '/student/assignments/:assignmentId',
  STUDENT_SCHEDULE: '/student/schedule',
  STUDENT_MATERIALS: '/student/materials',
  STUDENT_ATTENDANCE: '/student/attendance',
  STUDENT_NOTES: '/student/notes',
  STUDENT_NOTE_DETAIL: '/student/notes/:noteId',

  // Admin workspace
  ADMIN_DASHBOARD: '/admin',
  ADMIN_APPLICATIONS: '/admin/applications',

  // Admin User Management
  ADMIN_USERS: '/admin/users',
  ADMIN_USER_DETAIL: '/admin/users/:userId',

  // Admin Teacher Management
  ADMIN_TEACHERS: '/admin/teachers',
  ADMIN_TEACHER_DETAIL: '/admin/teachers/:teacherId',

  // Admin Curriculum Management
  ADMIN_CURRICULUM: '/admin/curriculum',
  ADMIN_LEARNING: '/admin/learning',

  // Admin Question Bank
  ADMIN_QUESTIONS: '/admin/questions',
  ADMIN_QUESTION_DETAIL: '/admin/questions/:questionId',

  // Admin Examination Management
  ADMIN_EXAMINATIONS: '/admin/examinations',
  ADMIN_EXAMINATION_DETAIL: '/admin/examinations/:examId',

  // Admin Reports & Analytics
  ADMIN_REPORTS: '/admin/reports',

  // Admin Teacher Notes monitoring
  ADMIN_NOTES: '/admin/notes',

  // Student Learning Engine
  STUDENT_PRACTICE: '/student/practice/:classId/:subjectId/:topicId',
  STUDENT_CHALLENGE: '/student/challenge/:classId/:subjectId/:topicId',
  STUDENT_EXAM: '/student/exam/:examId',
  STUDENT_RESULTS: '/student/results/:attemptId',
  STUDENT_HISTORY: '/student/history',
};
