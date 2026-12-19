import { ROUTES } from '../utils/routes';

export const USER_ROLES = {
  STUDENT: 'student',
  PARENT: 'parent',
  TEACHER: 'teacher',
  ADMIN: 'admin',
};

export const ROLE_LABELS = {
  [USER_ROLES.STUDENT]: 'Student',
  [USER_ROLES.PARENT]: 'Parent',
  [USER_ROLES.TEACHER]: 'Teacher',
  [USER_ROLES.ADMIN]: 'Administrator',
};

export const ROLE_HOME_ROUTES = {
  [USER_ROLES.STUDENT]: ROUTES.STUDENT_DASHBOARD,
  [USER_ROLES.PARENT]: ROUTES.PARENT_DASHBOARD,
  [USER_ROLES.TEACHER]: ROUTES.TEACHER_DASHBOARD,
  [USER_ROLES.ADMIN]: ROUTES.ADMIN_DASHBOARD,
};

export const ROLE_LOGIN_ROUTES = {
  [USER_ROLES.STUDENT]: ROUTES.STUDENT_LOGIN,
  [USER_ROLES.PARENT]: ROUTES.PARENT_LOGIN,
  [USER_ROLES.TEACHER]: ROUTES.TEACHER_LOGIN,
  [USER_ROLES.ADMIN]: ROUTES.ADMIN_LOGIN,
};

export const TEACHER_APPLICATION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

/**
 * Fictional prototype demo accounts for all 4 roles.
 * Contains no real personal information or private student records.
 */
export const DEMO_USERS = [
  {
    id: 'demo-student-1',
    name: 'Tunde Adeyemi',
    email: 'student@azprimary.demo',
    password: 'demo123',
    role: USER_ROLES.STUDENT,
    classId: 'primary-4',
    className: 'Primary 4',
    schoolName: 'Sunrise Model Primary School (Demo)',
    parentId: 'demo-parent-1',
    isDemo: true,
    createdAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'demo-student-2',
    name: 'Zainab Musa',
    email: 'zainab@azprimary.demo',
    password: 'demo123',
    role: USER_ROLES.STUDENT,
    classId: 'primary-2',
    className: 'Primary 2',
    schoolName: 'Sunrise Model Primary School (Demo)',
    parentId: 'demo-parent-1',
    isDemo: true,
    createdAt: '2026-01-12T09:00:00.000Z',
  },
  {
    id: 'demo-parent-1',
    name: 'Mrs. Ngozi Adeyemi',
    email: 'parent@azprimary.demo',
    password: 'demo123',
    role: USER_ROLES.PARENT,
    linkedStudentIds: ['demo-student-1', 'demo-student-2'],
    isDemo: true,
    createdAt: '2026-01-10T09:05:00.000Z',
  },
  {
    id: 'demo-teacher-1',
    name: 'Mr. Ibrahim Danjuma',
    email: 'teacher@azprimary.demo',
    password: 'demo123',
    role: USER_ROLES.TEACHER,
    assignedClassIds: ['primary-3', 'primary-4', 'primary-5'],
    specialtySubject: 'Mathematics & Quantitative Reasoning',
    // Approved teacher — can access the teacher dashboard
    approvalStatus: TEACHER_APPLICATION_STATUS.APPROVED,
    approvedAt: '2026-01-08T10:00:00.000Z',
    approvedBy: 'demo-admin-1',
    applicationId: 'app-demo-teacher-1',
    isDemo: true,
    createdAt: '2026-01-08T08:00:00.000Z',
  },
  {
    id: 'demo-admin-1',
    name: 'Dr. Funke Okafor',
    email: 'admin@azprimary.demo',
    password: 'demo123',
    role: USER_ROLES.ADMIN,
    title: 'Curriculum & Platform Lead',
    isDemo: true,
    createdAt: '2026-01-05T08:00:00.000Z',
  },
];
