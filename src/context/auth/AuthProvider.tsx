import { useState, useEffect, useCallback, useMemo, type ReactNode } from 'react';
import { AuthContext } from './AuthContext';
import { AUTH_STATE, type AuthContextType, type User } from './types';

const KEY = 'base_auth';

interface StoredAuth {
  token?: string | null;
  user?: Partial<User>;
}

const loadAuthState = (): StoredAuth | null => {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(KEY) : null;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.token ? parsed : null;
  } catch {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(KEY);
    }
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<{ user: User; token: string | null }>(() => {
    const stored = loadAuthState();
    if (!stored?.token) {
      return { user: AUTH_STATE.user, token: null };
    }
    return {
      user: { ...AUTH_STATE.user, ...stored.user },
      token: stored.token,
    };
  });

  const logout = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(KEY);
    }
    setAuthState({ user: AUTH_STATE.user, token: null });
  }, []);

  const setAuth = useCallback((user: Partial<User>, token?: string) => {
    setAuthState((current) => {
      const nextToken = token !== undefined ? token : current.token;
      const nextUser = { ...current.user, ...user };
      const persisted = { user: nextUser, token: nextToken };

      if (typeof window !== 'undefined') {
        localStorage.setItem(KEY, JSON.stringify(persisted));
      }

      return persisted;
    });
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };

    window.addEventListener('auth-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth-unauthorized', handleUnauthorized);
  }, [logout]);

  const value = useMemo<AuthContextType>(() => {
    return {
      user: authState.user,
      token: authState.token,
      isAuthenticated: Boolean(authState.token),
      setAuth,
      logout,
    };
  }, [authState.user, authState.token, setAuth, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}