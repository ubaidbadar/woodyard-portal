import { browserLocalPersistence, browserSessionPersistence, GoogleAuthProvider, onIdTokenChanged, signInWithCredential, signInWithEmailAndPassword, signInWithPopup,
  setPersistence, signOut, sendPasswordResetEmail, type User, type UserCredential } from 'firebase/auth';
import { firebaseAuth, requireAuth } from '../config/firebase';
import { UserError } from '../data/model';
import { createStore } from '../utils/store';
import { parseLogin } from './login_id';
import { firebaseErrorCode, isRevokedAccount } from './firebase_error';

interface Session { user: User | null; loading: boolean }
export const sessionStore = createStore<Session>({ user: null, loading: Boolean(firebaseAuth) });

const KEY = 'woodyard-logged-in';
/** What this browser opened last: the app, a setup that is not finished, or the login page. Only decides what to show in the moment before Firebase answers. */
export type Place = 'app' | 'setup' | null;
export const lastPlace = (): Place => { try { const saved = localStorage.getItem(KEY); return saved === 'app' || saved === 'setup' ? saved : null; } catch { return null; } };
export const rememberPlace = (place: Place) => { try { if (place) localStorage.setItem(KEY, place); else localStorage.removeItem(KEY); } catch { /* The login page shows first next time. */ } };

/** The profile a login has just read, so the first page after it needs no waiting. */
let opened: { uid: string; data: Record<string, unknown> } | null = null;
export const openedProfile = (uid: string) => (opened?.uid === uid ? opened.data : undefined);
export function rememberProfile(uid: string, data: Record<string, unknown>) {
  opened = { uid, data };
  rememberPlace(Object.keys((data.businesses ?? {}) as object).length ? 'app' : 'setup');
}

let latest: Session | null = null;
let steps = 0;
function publish() {
  if (steps || !latest) return;
  if (!latest.user) { opened = null; rememberPlace(null); }
  sessionStore.set(latest);
}
/**
 * Keeps the page as it is until all of `work` is done. Firebase says "logged in" after the first of several steps
 * (account, name, profile); following it at once would show half-ready pages one after the other.
 */
export async function asOneStep<T>(work: () => Promise<T>): Promise<T> {
  steps += 1;
  try {
    return await work();
  } finally {
    steps -= 1;
    publish();
  }
}

// Firebase is the single session source. It persists and refreshes tokens, including cross-tab changes.
if (firebaseAuth) {
  onIdTokenChanged(firebaseAuth, (user) => { latest = { user, loading: false }; publish(); }, () => { latest = { user: null, loading: false }; publish(); });
}

export async function validateSession() {
  const current = firebaseAuth?.currentUser;
  if (!current) return;
  try {
    await current.reload();
  } catch (error) {
    if (isRevokedAccount(error) && firebaseAuth?.currentUser?.uid === current.uid) await logout();
  }
}

/** Reads who logged in. Google can also make an account; it gets the same profile as in the app, and an existing one is never overwritten. */
async function openProfile(user: User, create: boolean) {
  const { db, doc, getDoc, setDoc, serverTimestamp } = await import('../config/firestore');
  const profile = doc(db, 'users', user.uid);
  const found = await getDoc(profile);
  const data = found.data();
  if (data) return rememberProfile(user.uid, data);
  const fresh = { name: user.displayName ?? '', login: user.email ?? '', businesses: {} };
  if (create) await setDoc(profile, { ...fresh, createdAt: serverTimestamp() }, { merge: true });
  rememberProfile(user.uid, fresh);
}

export async function login(identifier: string, password: string, stay = true) {
  const parsed = parseLogin(identifier);
  if (!parsed) throw new UserError('Enter a valid phone number or email.', 'id');
  if (!password) throw new UserError('Type your password.', 'password');
  const auth = requireAuth();
  await asOneStep(async () => {
    // Not staying logged in: the session ends with this browser window.
    await setPersistence(auth, stay ? browserLocalPersistence : browserSessionPersistence);
    let done: UserCredential;
    try {
      done = await signInWithEmailAndPassword(auth, parsed.email, password);
    } catch (error) {
      if (!parsed.phone || !['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(firebaseErrorCode(error))) throw error;
      const { db, doc, getDoc } = await import('../config/firestore');
      const mapping = await getDoc(doc(db, 'logins', parsed.email));
      const mapped = mapping.data()?.authEmail;
      if (typeof mapped !== 'string' || mapped === parsed.email) throw error;
      done = await signInWithEmailAndPassword(auth, mapped, password);
    }
    // Logged in already: the next page can read the profile itself if this did not work.
    await openProfile(done.user, false).catch(() => {});
  });
}

async function withGoogle(signIn: () => Promise<UserCredential>) {
  await asOneStep(async () => {
    await setPersistence(requireAuth(), browserLocalPersistence);
    await openProfile((await signIn()).user, true);
  });
}
/** Opens Google's window. Always lists the accounts, so nobody is logged in with the wrong one. */
export function loginGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  // Started before anything is waited for: browsers block a window that opens later than the click.
  const popup = signInWithPopup(requireAuth(), provider);
  return withGoogle(() => popup);
}
/** For the account tapped on Google's card (oneTap.ts). */
export const loginGoogleToken = (idToken: string) => withGoogle(() => signInWithCredential(requireAuth(), GoogleAuthProvider.credential(idToken)));

export async function resetPassword(email: string) {
  const parsed = parseLogin(email);
  if (!parsed || parsed.phone) throw new UserError('Enter your account email.', 'email');
  await sendPasswordResetEmail(requireAuth(), parsed.email);
}

export async function getToken() {
  return (await firebaseAuth?.currentUser?.getIdToken()) ?? null;
}

export async function logout() {
  if (firebaseAuth) await signOut(firebaseAuth);
}
