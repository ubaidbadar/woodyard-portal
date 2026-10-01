import { useStore } from '../utils/store';
import { logout, sessionStore, setAuth } from './session';
import type { Auth } from './types';

export function useAuth(): Auth {
  const { user, token } = useStore(sessionStore);
  return { user, token, isAuthenticated: Boolean(token), setAuth, logout };
}
