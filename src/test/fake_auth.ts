/**
 * Stands in for firebase/auth and firebase/app in demo mode. Starts logged in as the owner, or logged out with ?signed-out.
 * Any password works. Like Firebase, it says "logged in" before the sign-up itself is finished.
 */
interface FakeUser { uid: string; displayName: string; email: string; providerData: { providerId: string }[]; reload: () => Promise<void>; getIdToken: () => Promise<string> }
const makeUser = (uid: string, displayName: string, email: string, provider = 'password'): FakeUser =>
  ({ uid, displayName, email, providerData: [{ providerId: provider }], reload: async () => {}, getIdToken: async () => '' });
const owner = () => makeUser('owner', 'Rehan', '923001234567@phone.woodyard.app');
const search = typeof location === 'undefined' ? '' : location.search;
let delay = 0;
export const slowAuth = (ms: number) => { delay = ms; };
const wait = () => new Promise<void>((resolve) => { if (delay) setTimeout(resolve, delay); else resolve(); });

const KEY = 'demo-user';
const saved = () => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as string[] | null; } catch { return null; } };
const start = () => { const was = saved(); return was ? makeUser(was[0]!, was[1]!, was[2]!, was[3]) : search.includes('signed-out') ? null : owner(); };
const auth = { currentUser: start(), app: { options: {} } };
const observers = new Set<(user: FakeUser | null) => void>();
function become(user: FakeUser | null) {
  auth.currentUser = user;
  try { if (user) sessionStorage.setItem(KEY, JSON.stringify([user.uid, user.displayName, user.email, user.providerData[0]!.providerId])); else sessionStorage.removeItem(KEY); } catch { /* Kept for this page. */ }
  observers.forEach((next) => next(user));
}
const signIn = async (user: FakeUser) => { await wait(); become(user); return { user }; };
const nothing = async () => { throw new Error('Not available in the demo.'); };

export const getApps = () => [];
export const initializeApp = () => ({ options: {} });
export const deleteApp = async () => {};
export const getAuth = () => auth;
export const onIdTokenChanged = (_auth: unknown, next: (user: unknown) => void) => {
  observers.add(next);
  void wait().then(() => next(auth.currentUser));
  return () => observers.delete(next);
};
export const signInWithEmailAndPassword = async (_auth: unknown, email: string, password: string) => {
  if (password === 'wrong') { await wait(); throw Object.assign(new Error(), { code: 'auth/invalid-credential' }); }
  return signIn(email.startsWith('92300') ? owner() : makeUser('u-' + email, '', email));
};
export const createUserWithEmailAndPassword = (_auth: unknown, email: string) => signIn(makeUser('u-' + email, '', email));
export const signInWithPopup = () => signIn(makeUser('google', 'Sana Khan', 'sana@gmail.com', 'google.com'));
export const signInWithCredential = signInWithPopup;
export const updateProfile = async (user: FakeUser, part: { displayName: string }) => { await wait(); user.displayName = part.displayName; };
export const signOut = async () => { await wait(); become(null); };
export const deleteUser = signOut;
export const reauthenticateWithCredential = wait;
export const sendPasswordResetEmail = wait;
export const updatePassword = wait;
export const verifyPasswordResetCode = async (_auth: unknown, code: string) => { await wait(); if (code !== 'good') throw Object.assign(new Error(), { code: 'auth/invalid-action-code' }); return 'rehan@gmail.com'; };
export const confirmPasswordReset = verifyPasswordResetCode;
export const verifyBeforeUpdateEmail = wait;
export const setPersistence = async () => {};
export const browserLocalPersistence = {};
export const browserSessionPersistence = {};
export class GoogleAuthProvider { static credential = () => ({}); setCustomParameters() {} }
export const EmailAuthProvider = { credential: () => ({}) };
export { nothing as linkWithPopup };
