import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { DEMO_USERS, ROLE_HOME_ROUTES, USER_ROLES } from '../data/demoUsers';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';
import { AuthContext } from './authContextObject';

function sanitizePublicUser(user) {
  if (!user) return null;
  const { password: _password, ...safeUser } = user;
  return safeUser;
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [serverSession, setServerSession] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  // Legacy localStorage state preserved only for Phase 2 Admin pages until migrated.
  const [users, setUsers] = useState(() => {
    const stored = readStorage(STORAGE_KEYS.USERS, null);
    return Array.isArray(stored) ? stored : [];
  });
  const [teacherApplications, setTeacherApplications] = useState(() => {
    const stored = readStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, null);
    return Array.isArray(stored) ? stored : [];
  });

  const refreshFromStorage = useCallback(() => {
    const latestUsers = readStorage(STORAGE_KEYS.USERS, []);
    const latestApps = readStorage(STORAGE_KEYS.TEACHER_APPLICATIONS, []);
    setUsers(Array.isArray(latestUsers) ? latestUsers : []);
    setTeacherApplications(Array.isArray(latestApps) ? latestApps : []);
  }, []);

  // Hydrate authenticated user exclusively from the server session.
  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then((data) => {
        if (!active) return;
        setCurrentUser(data?.user ?? null);
        setServerSession(Boolean(data?.user));
      })
      .catch(() => {
        if (!active) return;
        setCurrentUser(null);
        setServerSession(false);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    try {
      const data = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });
      const user = data?.user ?? null;
      setCurrentUser(user);
      setServerSession(Boolean(user));
      const redirectTo = (user && ROLE_HOME_ROUTES[user.role]) || '/';
      return { ok: true, user, role: user?.role, redirectTo };
    } catch (error) {
      setServerSession(false);
      return {
        ok: false,
        error:
          error?.message ||
          'Invalid email address or password. Please check your details and try again.',
      };
    }
  }, []);

  const loginAsDemoRole = useCallback(
    async (role) => {
      const demo = DEMO_USERS.find((u) => u.role === role);
      if (!demo) {
        return { ok: false, error: 'Demo account is not available for this role.' };
      }
      return login({ email: demo.email, password: demo.password });
    },
    [login]
  );

  const registerStudent = useCallback(async ({ name, email, classId, password }) => {
    try {
      const data = await api.post('/auth/register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        classId,
        password,
      });
      const user = data?.user ?? null;
      setCurrentUser(user);
      setServerSession(Boolean(user));
      const redirectTo = (user && ROLE_HOME_ROUTES[user.role]) || ROLE_HOME_ROUTES[USER_ROLES.STUDENT];
      return { ok: true, user, redirectTo };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to create your account. Please try again.',
      };
    }
  }, []);

  const registerParent = useCallback(async ({ name, email, phone, password }) => {
    try {
      const data = await api.post('/auth/parent-register', {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone?.trim() || undefined,
        password,
      });
      const user = data?.user ?? null;
      setCurrentUser(user);
      setServerSession(Boolean(user));
      const redirectTo = (user && ROLE_HOME_ROUTES[user.role]) || ROLE_HOME_ROUTES[USER_ROLES.PARENT];
      return { ok: true, user, redirectTo };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to create your parent account. Please try again.',
      };
    }
  }, []);

  const forgotPassword = useCallback(async ({ email }) => {
    try {
      await api.post('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to process password reset request. Please try again.',
      };
    }
  }, []);

  const resetPassword = useCallback(async ({ token, password }) => {
    try {
      await api.post('/auth/reset-password', {
        token,
        password,
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to reset your password. Please try again.',
      };
    }
  }, []);

  const register = useCallback(
    async (payload) => registerStudent(payload),
    [registerStudent]
  );

  const applyAsTeacher = useCallback(
    async ({
      name,
      email,
      phone,
      schoolName,
      experience,
      subjectsTaught,
      classLevels,
      password,
    }) => {
      try {
        const data = await api.post('/auth/teacher-register', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          schoolName: schoolName.trim(),
          experience,
          subjectsTaught,
          classLevels,
          password,
        });
        const user = data?.user ?? null;
        setCurrentUser(user);
        setServerSession(Boolean(user));
        return { ok: true, user };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Unable to submit your teacher application. Please try again.',
        };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear client state even if the network request fails.
    } finally {
      setCurrentUser(null);
      setServerSession(false);
    }
  }, []);

  const decideTeacherApplication = useCallback(
    async ({ applicationId, decision, decisionNote }) => {
      try {
        const data = await api.post(`/api/admin/teacher-applications/${applicationId}/decide`, {
          decision,
          decisionNote,
        });
        return { ok: true, data };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Unable to process teacher application decision.',
        };
      }
    },
    []
  );

  const createAdmin = useCallback(
    async ({ name, email, password }) => {
      try {
        const data = await api.post('/api/admin/create-admin', {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        });
        return { ok: true, user: data?.user ?? null };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Unable to create admin account.',
        };
      }
    },
    []
  );

  const updateCurrentUserProfile = useCallback(
    async ({ name, email }) => {
      try {
        const data = await api.patch('/api/auth/profile', {
          name: name?.trim(),
          email: email?.trim().toLowerCase(),
        });
        setCurrentUser(data?.user ?? null);
        return { ok: true, user: data?.user ?? null };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Unable to update profile.',
        };
      }
    },
    []
  );

  const updateUserById = useCallback(
    async ({ userId, updates }) => {
      try {
        const data = await api.patch(`/api/admin/users/${userId}`, updates);
        return { ok: true, user: data?.user ?? null };
      } catch (error) {
        return {
          ok: false,
          error: error?.message || 'Unable to update user.',
        };
      }
    },
    []
  );

  const resetDemoData = useCallback(() => {
    if (currentUser?.role !== USER_ROLES.ADMIN) {
      return { ok: false, error: 'Admin access required.' };
    }
    writeStorage(STORAGE_KEYS.USERS, []);
    setDataVersion((v) => v + 1);
    return { ok: true };
  }, [currentUser]);

  return (
    <AuthContext.Provider
      value={{
        users: users.map(sanitizePublicUser),
        currentUser,
        isAuthenticated: Boolean(currentUser),
        authLoading,
        serverSession,
        teacherApplications,
        login,
        loginAsDemoRole,
        register,
        registerStudent,
        registerParent,
        applyAsTeacher,
        decideTeacherApplication,
        createAdmin,
        forgotPassword,
        resetPassword,
        logout,
        updateCurrentUserProfile,
        updateUserById,
        resetDemoData,
        refreshFromStorage,
        dataVersion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
