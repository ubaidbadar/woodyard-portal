import { useEffect } from 'react';
import { useStore } from '../utils/store';
import { sessionStore, logout, validateSession } from './session';

export function useAuth() {
  const session = useStore(sessionStore);
  const uid = session.user?.uid;
  useEffect(() => {
    if (!uid) return;
    const check = () => { if (!document.hidden) void validateSession().catch(() => {}); };
    check();
    window.addEventListener('focus', check);
    const timer = window.setInterval(check, 60_000);
    return () => {
      window.removeEventListener('focus', check);
      window.clearInterval(timer);
    };
  }, [uid]);
  return { ...session, isAuthenticated: Boolean(session.user), logout };
}
