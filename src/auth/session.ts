import { browserLocalPersistence, browserSessionPersistence, GoogleAuthProvider, onIdTokenChanged, signInWithEmailAndPassword, signInWithPopup,
  setPersistence, signOut, sendPasswordResetEmail, type User } from 'firebase/auth';
import { firebaseAuth, requireAuth } from '../config/firebase';
import { UserError } from '../data/model';
import { createStore } from '../utils/store';
import { parseLogin } from './login_id';
import { firebaseErrorCode, isRevokedAccount } from './firebase_error';

export const sessionStore = createStore<{ user: User | null; loading: boolean }>({
  user: null, loading: Boolean(firebaseAuth),
});

const KEY = 'woodyard-logged-in';
/** Whether someone was logged in here last time. Only decides what to show in the moment before Firebase answers. */
export const wasLoggedIn = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const rememberLogin = (user: User | null) => { try { if (user) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* The login page shows first next time. */ } };

// Firebase is the single session source. It persists and refreshes tokens, including cross-tab changes.
if (firebaseAuth) {
  onIdTokenChanged(firebaseAuth, (user) => { rememberLogin(user); sessionStore.set({ user, loading: false }); },
    () => sessionStore.set({ user: null, loading: false }));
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

export async function login(identifier: string, password: string, stay = true) {
  const parsed = parseLogin(identifier);
  if (!parsed) throw new UserError('Enter a valid phone number or email.', 'id');
  if (!password) throw new UserError('Type your password.', 'password');
  const auth = requireAuth();
  // Not staying logged in: the session ends with this browser window.
  await setPersistence(auth, stay ? browserLocalPersistence : browserSessionPersistence);
  try {
    await signInWithEmailAndPassword(auth, parsed.email, password);
  } catch (error) {
    if (!parsed.phone || !['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(firebaseErrorCode(error))) throw error;
    const { db, doc, getDoc } = await import('../config/firestore');
    const mapping = await getDoc(doc(db, 'logins', parsed.email));
    const mapped = mapping.data()?.authEmail;
    if (typeof mapped !== 'string' || mapped === parsed.email) throw error;
    await signInWithEmailAndPassword(auth, mapped, password);
  }
}

export async function loginGoogle() {
  const auth = requireAuth();
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  // Google can create an account. Initialize a compatible profile so Android setup can
  // add a phone/business later. Never overwrite existing membership data.
  const { db, doc, getDoc, setDoc, serverTimestamp } = await import('../config/firestore');
  const profile = doc(db, 'users', user.uid);
  if (!(await getDoc(profile)).exists()) {
    await setDoc(profile, {
      name: user.displayName ?? '', login: user.email ?? '', businesses: {}, createdAt: serverTimestamp(),
    }, { merge: true });
  }
}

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
