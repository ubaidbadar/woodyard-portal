import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string; reload: () => Promise<void>; getIdToken: () => Promise<string> } },
  observer: undefined as ((user: null) => void) | undefined, signOut: vi.fn(), signIn: vi.fn(), doc: vi.fn(), getDoc: vi.fn(),
}));
vi.mock('../config/firebase', () => ({
  firebaseAuth: mocks.auth,
  requireAuth: () => mocks.auth,
}));
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: vi.fn(), onIdTokenChanged: (_auth: unknown, callback: (user: null) => void) => { mocks.observer = callback; }, signInWithEmailAndPassword: mocks.signIn,
  setPersistence: vi.fn(), browserLocalPersistence: {}, browserSessionPersistence: {}, signInWithPopup: vi.fn(), signOut: mocks.signOut, sendPasswordResetEmail: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({ initializeFirestore: () => ({}), persistentLocalCache: vi.fn(), persistentMultipleTabManager: vi.fn(), doc: mocks.doc, getDoc: mocks.getDoc, serverTimestamp: vi.fn(), setDoc: vi.fn() }));

import { getToken, login, sessionStore, validateSession } from './session';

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
    mocks.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' }).mockResolvedValueOnce({});
    mocks.getDoc.mockResolvedValue({ data: () => ({ authEmail: 'user@example.com' }) });
    await login('0300 1234567', 'secret');
    expect(mocks.signIn).toHaveBeenNthCalledWith(1, mocks.auth, '923001234567@phone.woodyard.app', 'secret');
    expect(mocks.signIn).toHaveBeenNthCalledWith(2, mocks.auth, 'user@example.com', 'secret');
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
