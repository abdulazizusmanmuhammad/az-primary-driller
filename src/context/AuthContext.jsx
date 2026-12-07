import { useCallback, useState } from 'react';
import { DEMO_USERS, ROLE_HOME_ROUTES, USER_ROLES } from '../data/demoUsers';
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

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(loadSeededUsers);
  const [currentUser, setCurrentUser] = useState(() => loadInitialSession(loadSeededUsers()));
  const [dataVersion, setDataVersion] = useState(0);

  const persistSession = useCallback((user) => {
    if (user) {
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
          error: 'Invalid email address or password. Try a demo account or check your details.',
        };
      }

      persistSession(matched);
      return {
        ok: true,
        user: sanitizePublicUser(matched),
        redirectTo: ROLE_HOME_ROUTES[matched.role],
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
      };
    },
    [users, persistSession]
  );

  const register = useCallback(
    ({ name, email, password, role, classId }) => {
      const normalizedEmail = email.trim().toLowerCase();
      const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
      if (exists) {
        return {
          ok: false,
          error: 'An account with this email already exists in this browser. Please sign in instead.',
        };
      }

      const selectedClass = PRIMARY_CLASSES.find((cls) => cls.id === classId) || PRIMARY_CLASSES[0];
      const newUser = {
        id: `user-${Date.now()}`,
        name: name.trim(),
        email: normalizedEmail,
        password,
        role,
        ...(role === USER_ROLES.STUDENT
          ? {
              classId: selectedClass.id,
              className: selectedClass.name,
              schoolName: 'Registered Demo Pupil',
            }
          : {}),
        ...(role === USER_ROLES.PARENT ? { linkedStudentIds: ['demo-student-1'] } : {}),
        ...(role === USER_ROLES.TEACHER ? { assignedClassIds: ['primary-4'] } : {}),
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
          schoolName:
            updates.schoolName !== undefined ? updates.schoolName.trim() : u.schoolName,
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
      setUsers(freshUsers);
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
        login,
        loginAsDemoRole,
        register,
        logout,
        updateCurrentUserProfile,
        resetDemoData,
        dataVersion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
