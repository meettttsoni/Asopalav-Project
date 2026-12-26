import React, { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem('auth_token'));
  const [userName, setUserName] = useState(() => window.localStorage.getItem('auth_name') || '');
  const [userEmail, setUserEmail] = useState(() => window.localStorage.getItem('auth_email') || '');
  const [userId, setUserId] = useState(() => window.localStorage.getItem('auth_id') || '');
  const [userRole, setUserRole] = useState(() => window.localStorage.getItem('auth_role') || 'user');

  const persistSession = useCallback((newToken, user) => {
    const role = user.role || 'user';
    window.localStorage.setItem('auth_token', newToken);
    window.localStorage.setItem('auth_name', user.name || '');
    window.localStorage.setItem('auth_email', user.email || '');
    window.localStorage.setItem('auth_id', user.id || '');
    window.localStorage.setItem('auth_role', role);
    setToken(newToken);
    setUserName(user.name || '');
    setUserEmail(user.email || '');
    setUserId(user.id || '');
    setUserRole(role);
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem('auth_token');
    window.localStorage.removeItem('auth_name');
    window.localStorage.removeItem('auth_email');
    window.localStorage.removeItem('auth_id');
    window.localStorage.removeItem('auth_role');
    setToken(null);
    setUserName('');
    setUserEmail('');
    setUserId('');
    setUserRole('user');
  }, []);

  useEffect(() => {
    if (!token) return;
    let active = true;
    api
      .me()
      .then((res) => {
        if (active && res?.user) {
          const role = res.user.role || 'user';
          setUserName(res.user.name || '');
          setUserEmail(res.user.email || '');
          setUserId(res.user.id || '');
          setUserRole(role);
          window.localStorage.setItem('auth_role', role);
        }
      })
      .catch((err) => {
        if (active && err.status === 401) {
          signOut();
        }
      });
    return () => {
      active = false;
    };
  }, [token, signOut]);

  const signUp = useCallback(
    async (name, email, password) => {
      try {
        const res = await api.register({ name, email, password });
        persistSession(res.token, res.user);
        return { success: true, user: res.user };
      } catch (err) {
        return { success: false, error: err.message || 'Could not create account.' };
      }
    },
    [persistSession]
  );

  const signIn = useCallback(
    async (email, password) => {
      try {
        const res = await api.login({ email, password });
        persistSession(res.token, res.user);
        return { success: true, user: res.user };
      } catch (err) {
        return { success: false, error: err.message || 'Invalid email or password.' };
      }
    },
    [persistSession]
  );

  const value = useMemo(
    () => ({
      token,
      userId,
      userName,
      userEmail,
      userRole,
      isAdmin: userRole === 'admin',
      isAuthenticated: !!token,
      signIn,
      signUp,
      signOut
    }),
    [token, userId, userName, userEmail, userRole, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
