import { useCallback, useEffect, useState } from 'react';
import { DEMO_USERS, ROLE_HOME_ROUTES, TEACHER_APPLICATION_STATUS, USER_ROLES } from '../data/demoUsers';
import { PRIMARY_CLASSES } from '../data/curriculumPreview';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';
import { AuthContext } from './authContextObject';

function sanitizePublicUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

function loadSeededUsers() {
  const stored = readStorage(STORAGE_KEYS.USERS, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeStorage(STORAGE_KEYS.USERS, DEMO_USERS);
  return DEMO_USERS;
}

function loadInitialSession(users) {
  const session = readStorage(STORAGE_KEYS.SESSION, null);
  if (!session?.userId) return null;
  const matched = users.find((u) => u.id === session.userId);
  return matched ? sanitizePublicUser(matched) : null;
}

function loadTeacherApplications() {
  const stored = readStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  // Seed a demo application for the existing approved demo teacher so the
  // admin approval flow can be demonstrated out of the box.
  const seed = [
    {
      id: 'app-demo-teacher-1',
      userId: 'demo-teacher-1',
      name: 'Mr. Ibrahim Danjuma',
      email: 'teacher@azprimary.demo',
      phone: '08012345678',
      schoolName: 'Sunrise Model Primary School (Demo)',
      experience: '5–10 years',
      subjectsTaught: ['mathematics', 'quantitative-reasoning'],
      classLevels: ['primary-3', 'primary-4', 'primary-5'],
      status: TEACHER_APPLICATION_STATUS.APPROVED,
      submittedAt: '2026-01-08T08:00:00.000Z',
      decidedAt: '2026-01-08T10:00:00.000Z',
      decidedBy: 'demo-admin-1',
      decisionNote: 'Verified credentials. Welcome aboard.',
    },
  ];
  writeStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, seed);
  return seed;
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadSeededUsers);
  const [currentUser, setCurrentUser] = useState(() => loadInitialSession(loadSeededUsers()));
  const [dataVersion, setDataVersion] = useState(0);
  const [teacherApplications, setTeacherApplications] = useState(loadTeacherApplications);

  /**
   * Re-read users and teacher applications from localStorage.
   * Called on mount by admin pages and after cross-tab storage events.
   */
  const refreshFromStorage = useCallback(() => {
    const latestUsers = loadSeededUsers();
    const latestApps = readStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, []);
    setUsers(latestUsers);
    setTeacherApplications(Array.isArray(latestApps) ? latestApps : []);
  }, []);

  /**
   * Listen for localStorage changes made in other browser tabs.
   * When the teacher submits from one tab and the admin is on another,
   * this event fires and syncs the admin's in-memory state.
   */
  useEffect(() => {
    function handleStorageEvent(event) {
      if (event.key === STORAGE_KEYS.TEACHER_APPLICATIONS && event.newValue !== null) {
        try {
          const updated = JSON.parse(event.newValue);
          if (Array.isArray(updated)) {
            setTeacherApplications(updated);
          }
        } catch {
          // Ignore malformed values
        }
      }
      if (event.key === STORAGE_KEYS.USERS && event.newValue !== null) {
        try {
          const updated = JSON.parse(event.newValue);
          if (Array.isArray(updated)) {
            setUsers(updated);
          }
        } catch {
          // Ignore malformed values
        }
      }
    }
    window.addEventListener('storage', handleStorageEvent);
    return () => window.removeEventListener('storage', handleStorageEvent);
  }, []);

  const persistSession = useCallback((user) => {    if (user) {
      writeStorage(STORAGE_KEYS.SESSION, { userId: user.id, loggedInAt: new Date().toISOString() });
      setCurrentUser(sanitizePublicUser(user));
    } else {
      removeStorage(STORAGE_KEYS.SESSION);
      setCurrentUser(null);
    }
  }, []);

  const login = useCallback(
    ({ email, password }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const matched = users.find((u) => u.email.toLowerCase() === normalizedEmail);

      if (!matched || matched.password !== password) {
        return {
          ok: false,
          error: 'Invalid email address or password. Please check your details and try again.',
        };
      }

      persistSession(matched);
      return {
        ok: true,
        user: sanitizePublicUser(matched),
        redirectTo: ROLE_HOME_ROUTES[matched.role],
        role: matched.role,
        approvalStatus: matched.approvalStatus || null,
      };
    },
    [users, persistSession]
  );

  const loginAsDemoRole = useCallback(
    (role) => {
      const demoAccount = users.find((u) => u.role === role && u.isDemo) || users.find((u) => u.role === role);
      if (!demoAccount) {
        return { ok: false, error: 'Demo account not found. Try resetting demo data.' };
      }
      persistSession(demoAccount);
      return {
        ok: true,
        user: sanitizePublicUser(demoAccount),
        redirectTo: ROLE_HOME_ROUTES[demoAccount.role],
        role: demoAccount.role,
        approvalStatus: demoAccount.approvalStatus || null,
      };
    },
    [users, persistSession]
  );

  const registerStudent = useCallback(
    ({ name, email, password, classId }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const selectedClass = PRIMARY_CLASSES.find((cls) => cls.id === classId) || PRIMARY_CLASSES[0];
      const newUser = {
        id: `user-${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        password,
        role: USER_ROLES.STUDENT,
        classId: selectedClass.id,
        className: selectedClass.name,
        schoolName: '',
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      const nextUsers = [...users, newUser];
      setUsers(nextUsers);
      writeStorage(STORAGE_KEYS.USERS, nextUsers);
      persistSession(newUser);

      return {
        ok: true,
        user: sanitizePublicUser(newUser),
        redirectTo: ROLE_HOME_ROUTES[newUser.role],
      };
    },
    [users, persistSession]
  );

  /**
   * Legacy register kept for any remaining callers; routes students only.
   * Teachers go through applyAsTeacher instead.
   */
  const register = useCallback(
    ({ name, email, password, role, classId }) => {
      if (role === USER_ROLES.STUDENT) {
        return registerStudent({ name, email, password, classId });
      }
      return { ok: false, error: 'Use the dedicated registration path for this role.' };
    },
    [registerStudent]
  );

  /**
   * Submit a teacher application. Creates a pending user account and an
   * application record. The teacher cannot log in to the dashboard until
   * an admin approves the application.
   */
  const applyAsTeacher = useCallback(
    ({ name, email, password, phone, schoolName, experience, subjectsTaught, classLevels }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const userId = `teacher-${Date.now()}`;
      const applicationId = `app-${Date.now()}`;
      const now = new Date().toISOString();

      const newUser = {
        id: userId,
        name: name.trim(),
        email: normalizedEmail,
        password,
        role: USER_ROLES.TEACHER,
        phone: phone.trim(),
        schoolName: schoolName.trim(),
        experience: experience.trim(),
        subjectsTaught,
        assignedClassIds: classLevels,
        approvalStatus: TEACHER_APPLICATION_STATUS.PENDING,
        applicationId,
        isDemo: false,
        createdAt: now,
      };

      const application = {
        id: applicationId,
        userId,
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        schoolName: schoolName.trim(),
        experience: experience.trim(),
        subjectsTaught,
        classLevels,
        status: TEACHER_APPLICATION_STATUS.PENDING,
        submittedAt: now,
        decidedAt: null,
        decidedBy: null,
        decisionNote: '',
      };

      const nextUsers = [...users, newUser];
      const nextApplications = [...teacherApplications, application];

      setUsers(nextUsers);
      setTeacherApplications(nextApplications);
      writeStorage(STORAGE_KEYS.USERS, nextUsers);
      writeStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, nextApplications);

      return { ok: true, applicationId };
    },
    [users, teacherApplications]
  );

  /**
   * Admin approves or rejects a teacher application.
   * Only admins may call this; enforced by the UI via ProtectedRoute.
   */
  const decideTeacherApplication = useCallback(
    ({ applicationId, decision, note = '', adminId }) => {
      if (!currentUser || currentUser.role !== USER_ROLES.ADMIN) {
        return { ok: false, error: 'Only administrators can approve or reject applications.' };
      }
      const now = new Date().toISOString();
      const application = teacherApplications.find((a) => a.id === applicationId);
      if (!application) {
        return { ok: false, error: 'Application not found.' };
      }

      // Prevent an admin from approving/rejecting their own application
      if (currentUser.id === application.userId) {
        return { ok: false, error: 'You cannot approve or reject your own application.' };
      }

      const nextApplications = teacherApplications.map((a) =>
        a.id === applicationId
          ? { ...a, status: decision, decidedAt: now, decidedBy: adminId, decisionNote: note }
          : a
      );

      const nextUsers = users.map((u) =>
        u.applicationId === applicationId
          ? { ...u, approvalStatus: decision, approvedAt: decision === TEACHER_APPLICATION_STATUS.APPROVED ? now : null, approvedBy: adminId }
          : u
      );

      // Keep session in sync if the current user's status was updated
      if (currentUser.applicationId === applicationId) {
        const updatedSelf = nextUsers.find((u) => u.id === currentUser.id);
        if (updatedSelf) persistSession(updatedSelf);
      }

      setTeacherApplications(nextApplications);
      setUsers(nextUsers);
      writeStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, nextApplications);
      writeStorage(STORAGE_KEYS.USERS, nextUsers);

      return { ok: true };
    },
    [currentUser, teacherApplications, users, persistSession]
  );

  const logout = useCallback(() => {
    persistSession(null);
  }, [persistSession]);

  const updateCurrentUserProfile = useCallback(
    (updates) => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };

      const nextUsers = users.map((u) => {
        if (u.id !== currentUser.id) return u;
        const selectedClass = updates.classId
          ? PRIMARY_CLASSES.find((cls) => cls.id === updates.classId)
          : null;
        return {
          ...u,
          name: updates.name ? updates.name.trim() : u.name,
          schoolName: updates.schoolName !== undefined ? updates.schoolName.trim() : u.schoolName,
          ...(selectedClass ? { classId: selectedClass.id, className: selectedClass.name } : {}),
        };
      });

      const updatedUser = nextUsers.find((u) => u.id === currentUser.id);
      setUsers(nextUsers);
      writeStorage(STORAGE_KEYS.USERS, nextUsers);
      setCurrentUser(sanitizePublicUser(updatedUser));
      return { ok: true, user: sanitizePublicUser(updatedUser) };
    },
    [currentUser, users]
  );

  const resetDemoData = useCallback(
    ({ keepRole } = {}) => {
      const freshUsers = DEMO_USERS.map((u) => ({ ...u }));
      writeStorage(STORAGE_KEYS.USERS, freshUsers);
      removeStorage(STORAGE_KEYS.STUDENT_PROGRESS);
      removeStorage(STORAGE_KEYS.CLASSES);
      removeStorage(STORAGE_KEYS.SUBJECTS);
      removeStorage(STORAGE_KEYS.TOPICS);
      removeStorage(STORAGE_KEYS.CONTACT_ENQUIRIES);
      removeStorage(STORAGE_KEYS.TEACHER_APPLICATIONS);
      setUsers(freshUsers);
      setTeacherApplications(loadTeacherApplications());
      setDataVersion((v) => v + 1);

      if (keepRole) {
        const target = freshUsers.find((u) => u.role === keepRole);
        if (target) {
          persistSession(target);
          return sanitizePublicUser(target);
        }
      }

      persistSession(null);
      return null;
    },
    [persistSession]
  );

  return (
    <AuthContext.Provider
      value={{
        users: users.map(sanitizePublicUser),
        currentUser,
        isAuthenticated: Boolean(currentUser),
        teacherApplications,
        login,
        loginAsDemoRole,
        register,
        registerStudent,
        applyAsTeacher,
        decideTeacherApplication,
        logout,
        updateCurrentUserProfile,
        resetDemoData,
        refreshFromStorage,
        dataVersion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
