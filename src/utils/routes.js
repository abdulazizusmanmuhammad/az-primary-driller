/**
 * Centralized route path constants for AZ Primary Drill.
 * Public, Student, Parent, Teacher, and Admin routes will be mounted incrementally across phases.
 */
export const ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  FEATURES: '/features',
  HOW_IT_WORKS: '/how-it-works',
  CONTACT: '/contact',
  LOGIN: '/login',
  REGISTER: '/register',

  STUDENT_DASHBOARD: '/student',
  STUDENT_CLASSES: '/student/classes',
  STUDENT_SUBJECTS: '/student/subjects',
  STUDENT_TOPICS: '/student/topics',
  STUDENT_ACHIEVEMENTS: '/student/achievements',
  STUDENT_PROFILE: '/student/profile',
  PARENT_DASHBOARD: '/parent',
  TEACHER_DASHBOARD: '/teacher',
  ADMIN_DASHBOARD: '/admin',
};
