import { createStore } from '../utils/store';
import { EMPTY_USER, type Session, type User } from './types';

const STORAGE_KEY = 'base_auth';
const SIGNED_OUT: Session = { user: EMPTY_USER, token: null };

function loadSession(): Session {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (typeof stored?.token === 'string' && stored.token) {
      return { user: { ...EMPTY_USER, ...stored.user }, token: stored.token };
    }
  } catch {
    persist(null);
  }
  return SIGNED_OUT;
}

// Storage can be unavailable or full (private mode, quota); the session then lasts for this tab only.
function persist(session: Session | null) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to recover: the in-memory store below stays the source of truth.
  }
}

/** Single source of truth for the session, shared by React (`useAuth`) and the API client. */
export const sessionStore = createStore(loadSession());

// Signing in or out in one tab applies to every other open tab.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) sessionStore.set(loadSession());
});

export const getToken = () => sessionStore.get().token;

export function setAuth(user: Partial<User>, token?: string) {
  const current = sessionStore.get();
  const next = { user: { ...current.user, ...user }, token: token ?? current.token };
  persist(next);
  sessionStore.set(next);
}

export function logout() {
  persist(null);
  sessionStore.set(SIGNED_OUT);
}
