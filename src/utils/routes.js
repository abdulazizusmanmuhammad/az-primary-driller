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

  // Student workspace (dashboard is the index)
  STUDENT_DASHBOARD: '/student',
  STUDENT_CLASSES: '/student/classes',
  STUDENT_SUBJECTS: '/student/subjects',
  STUDENT_TOPICS: '/student/topics',
  STUDENT_ACHIEVEMENTS: '/student/achievements',
  STUDENT_PROFILE: '/student/profile',

  // Parent workspace
  PARENT_DASHBOARD: '/parent',

  // Teacher workspace
  TEACHER_DASHBOARD: '/teacher',

  // Admin workspace
  ADMIN_DASHBOARD: '/admin',
  ADMIN_APPLICATIONS: '/admin/applications',
};
