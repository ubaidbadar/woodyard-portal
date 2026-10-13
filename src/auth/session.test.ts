import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'base_auth';

// The store reads localStorage when the module is first evaluated, so each test loads a fresh copy.
async function loadSessionModule() {
  vi.resetModules();
  return import('./session');
}

describe('auth session', () => {
  beforeEach(() => localStorage.clear());

  it('starts signed out when nothing is stored', async () => {
    const { sessionStore, getToken } = await loadSessionModule();
    expect(getToken()).toBeNull();
    expect(sessionStore.get().user.id).toBe('');
  });

  it('restores a stored session and fills missing user fields', async () => {
    localStorage.setItem(KEY, JSON.stringify({ token: 'abc', user: { id: '1', name: 'Elena' } }));
    const { sessionStore } = await loadSessionModule();
    expect(sessionStore.get().token).toBe('abc');
    expect(sessionStore.get().user).toMatchObject({ id: '1', name: 'Elena', providers: [] });
  });

  it('discards corrupt storage and ignores a non-string token', async () => {
    localStorage.setItem(KEY, '{not json');
    expect((await loadSessionModule()).getToken()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();

    localStorage.setItem(KEY, JSON.stringify({ token: { evil: true } }));
    expect((await loadSessionModule()).getToken()).toBeNull();
  });

  it('setAuth merges the user, keeps the token when none is given, and persists', async () => {
    const { setAuth, sessionStore } = await loadSessionModule();
    setAuth({ id: '1', name: 'Elena' }, 'tok');
    setAuth({ email: 'elena@example.com' });

    expect(sessionStore.get()).toMatchObject({ token: 'tok', user: { id: '1', name: 'Elena', email: 'elena@example.com' } });
    expect(JSON.parse(localStorage.getItem(KEY)!).token).toBe('tok');
  });

  it('logout clears the store and storage', async () => {
    const { setAuth, logout, getToken } = await loadSessionModule();
    setAuth({ id: '1' }, 'tok');
    logout();
    expect(getToken()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('still signs in when storage is unavailable', async () => {
    const { setAuth, getToken } = await loadSessionModule();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    expect(() => setAuth({ id: '1' }, 'tok')).not.toThrow();
    expect(getToken()).toBe('tok');
  });

  it('follows a sign-out made in another tab', async () => {
    const { setAuth, getToken } = await loadSessionModule();
    setAuth({ id: '1' }, 'tok');

    localStorage.removeItem(KEY);
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    expect(getToken()).toBeNull();
  });
});
