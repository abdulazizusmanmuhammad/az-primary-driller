import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { ROLE_HOME_ROUTES, USER_ROLES } from '../data/roles';
import { AuthContext } from './authContextObject';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get('/auth/me')
      .then((data) => {
        if (!active) return;
        setCurrentUser(data?.user ?? null);
      })
      .catch(() => {
        if (!active) return;
        setCurrentUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password, expectedRole }) => {
    try {
      const data = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
        ...(expectedRole ? { expectedRole } : {}),
      });
      const user = data?.user ?? null;
      setCurrentUser(user);
      const redirectTo = (user && ROLE_HOME_ROUTES[user.role]) || '/';
      return { ok: true, user, role: user?.role, redirectTo };
    } catch (error) {
      return {
        ok: false,
        error:
          error?.message ||
          'Invalid email address or password. Please check your details and try again.',
      };
    }
  }, []);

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
      const data = await api.post('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      return { ok: true, devResetToken: data?.resetToken ?? null };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to process password reset request. Please try again.',
      };
    }
  }, []);

  const resetPassword = useCallback(async ({ token, password }) => {
    try {
      await api.post('/auth/reset-password', { token, password });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error?.message || 'Unable to reset your password. Please try again.',
      };
    }
  }, []);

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
    }
  }, []);

  const createAdmin = useCallback(async ({ name, email, password }) => {
    try {
      const data = await api.post('/admin/create-admin', {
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
  }, []);

  const updateCurrentUserProfile = useCallback(
    async ({ name, email, classId, schoolName, phone }) => {
      try {
        const data = await api.patch('/auth/profile', {
          ...(name !== undefined ? { name: name.trim() } : {}),
          ...(email !== undefined ? { email: email.trim().toLowerCase() } : {}),
          ...(classId !== undefined ? { classId } : {}),
          ...(schoolName !== undefined ? { schoolName: schoolName.trim() || null } : {}),
          ...(phone !== undefined ? { phone: phone.trim() || null } : {}),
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

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: Boolean(currentUser),
        authLoading,
        login,
        registerStudent,
        registerParent,
        applyAsTeacher,
        createAdmin,
        forgotPassword,
        resetPassword,
        logout,
        updateCurrentUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
