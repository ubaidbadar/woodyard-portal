import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string; reload: () => Promise<void>; getIdToken: () => Promise<string> } },
  observer: undefined as ((user: null | { uid: string }) => void) | undefined, signOut: vi.fn(), signIn: vi.fn(), doc: vi.fn(), getDoc: vi.fn(),
}));
vi.mock('../config/firebase', () => ({
  firebaseAuth: mocks.auth,
  requireAuth: () => mocks.auth,
}));
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: vi.fn(), onIdTokenChanged: (_auth: unknown, callback: (user: null | { uid: string }) => void) => { mocks.observer = callback; }, signInWithEmailAndPassword: mocks.signIn,
  setPersistence: vi.fn(), browserLocalPersistence: {}, browserSessionPersistence: {}, signInWithPopup: vi.fn(), signInWithCredential: vi.fn(), signOut: mocks.signOut, sendPasswordResetEmail: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({ initializeFirestore: () => ({}), persistentLocalCache: vi.fn(), persistentMultipleTabManager: vi.fn(), doc: mocks.doc, getDoc: mocks.getDoc, serverTimestamp: vi.fn(), setDoc: vi.fn() }));

import { asOneStep, getToken, knownBrowser, login, openedProfile, sessionStore, validateSession } from './session';

describe('Firebase session', () => {
  beforeEach(() => { mocks.auth.currentUser = null; mocks.signOut.mockClear(); mocks.signIn.mockReset(); });
  it('waits for the Firebase observer rather than a saved application token', () => {
    expect(sessionStore.get().loading).toBe(true);
    expect(mocks.observer).toBeTypeOf("function");
    mocks.observer?.(null);
    expect(sessionStore.get()).toEqual({ user: null, loading: false });
  });
  it('obtains a fresh token from Firebase', async () => {
    expect(await getToken()).toBeNull();
    mocks.auth.currentUser = { uid: 'u', reload: vi.fn(), getIdToken: async () => 'current' };
    expect(await getToken()).toBe('current');
  });
  it('uses the same phone alias as Android, including migrated emails', async () => {
    mocks.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' }).mockResolvedValueOnce({ user: { uid: 'u' } });
    mocks.getDoc.mockResolvedValue({ data: () => ({ authEmail: 'user@example.com' }) });
    await login('0300 1234567', 'secret');
    expect(mocks.signIn).toHaveBeenNthCalledWith(1, mocks.auth, '923001234567@phone.woodyard.app', 'secret');
    expect(mocks.signIn).toHaveBeenNthCalledWith(2, mocks.auth, 'user@example.com', 'secret');
  });
  it('says "logged in" only when every step of the login is done', async () => {
    const user = { uid: 'new' };
    await asOneStep(async () => {
      mocks.observer?.(user);
      await Promise.resolve();
      expect(sessionStore.get().user).toBeNull();
    });
    expect(sessionStore.get()).toEqual({ user, loading: false });
    // Also when a later step failed: the account is there, so the page must not stay on the login.
    mocks.observer?.(null);
    await expect(asOneStep(async () => { mocks.observer?.(user); throw new Error('offline'); })).rejects.toThrow('offline');
    expect(sessionStore.get().user).toBe(user);
    mocks.observer?.(null);
  });
  it('opens with the profile it has just read, and forgets it on logout', async () => {
    mocks.signIn.mockImplementationOnce(async () => { mocks.observer?.({ uid: 'u' }); return { user: { uid: 'u' } }; });
    mocks.getDoc.mockResolvedValue({ data: () => ({ name: 'Rehan', businesses: { demo: {} } }) });
    await login('user@example.com', 'secret');
    expect(openedProfile('u')).toMatchObject({ name: 'Rehan' });
    expect(openedProfile('someone-else')).toBeUndefined();
    expect(knownBrowser()).toBe(true);
    mocks.observer?.(null);
    expect(openedProfile('u')).toBeUndefined();
    expect(knownBrowser()).toBe(true);
  });
  it('signs out a revoked account but preserves an offline session', async () => {
    mocks.auth.currentUser = { uid: 'u', reload: vi.fn().mockRejectedValue({ code: 'auth/network-request-failed' }), getIdToken: vi.fn() };
    await validateSession();
    expect(mocks.signOut).not.toHaveBeenCalled();
    mocks.auth.currentUser.reload = vi.fn().mockRejectedValue({ code: 'auth/user-disabled' });
    await validateSession();
    expect(mocks.signOut).toHaveBeenCalledOnce();
  });
});
