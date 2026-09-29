import { useState, useEffect, ReactNode, useCallback } from 'react';
import { AuthContext } from './AuthContext';
import { AUTH_STATE, User } from './types';

const KEY = 'base_auth';

const loadAuthState = () => {
  try {
    const { token, user } = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return token ? { token, user, isAuthenticated: true } : {};
  } catch {
    localStorage.removeItem(KEY);
    return {};
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ ...AUTH_STATE, ...loadAuthState() });
  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('auth-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth-unauthorized', handleUnauthorized);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(KEY);
    setState(AUTH_STATE);
  }, []);

  const setAuth = (user: Partial<User>, token?: string) => {
    setState(s => {
      const authData = { user: { ...s.user, ...user }, token: token ?? s.token };
      localStorage.setItem(KEY, JSON.stringify(authData));
      return { ...s, ...authData, isAuthenticated: !!authData.token };
    });
  };

  const value = { ...state, setAuth, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}