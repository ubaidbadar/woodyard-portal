import { createStore } from '../utils/store';
import { EMPTY_USER, type Session, type User } from './types';

const STORAGE_KEY = 'base_auth';
const SIGNED_OUT: Session = { user: EMPTY_USER, token: null };

function loadSession(): Session {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (stored?.token) {
      return { user: { ...EMPTY_USER, ...stored.user }, token: stored.token };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return SIGNED_OUT;
}

/** Single source of truth for the session, shared by React (`useAuth`) and the API client. */
export const sessionStore = createStore(loadSession());

export const getToken = () => sessionStore.get().token;

export function setAuth(user: Partial<User>, token?: string) {
  const current = sessionStore.get();
  const next = { user: { ...current.user, ...user }, token: token ?? current.token };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  sessionStore.set(next);
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStore.set(SIGNED_OUT);
}
