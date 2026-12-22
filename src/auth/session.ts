import { browserLocalPersistence, browserSessionPersistence, GoogleAuthProvider, onIdTokenChanged, signInWithEmailAndPassword, signInWithPopup,
  setPersistence, signOut, sendPasswordResetEmail, type User } from 'firebase/auth';
import { firebaseAuth, requireAuth } from '../config/firebase';
import { createStore } from '../utils/store';
import { parseLogin } from './login_id';
import { firebaseErrorCode, isRevokedAccount } from './firebase_error';

export const sessionStore = createStore<{ user: User | null; loading: boolean }>({
  user: null, loading: Boolean(firebaseAuth),
});

// Firebase is the single session source. It persists and refreshes tokens, including cross-tab changes.
if (firebaseAuth) {
  onIdTokenChanged(firebaseAuth, (user) => sessionStore.set({ user, loading: false }),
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
  if (!parsed) throw new Error('Enter a valid phone number or email.');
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
  if (!parsed || parsed.phone) throw new Error('Enter your account email.');
  await sendPasswordResetEmail(requireAuth(), parsed.email);
}

export async function getToken() {
  return (await firebaseAuth?.currentUser?.getIdToken()) ?? null;
}

export async function logout() {
  if (firebaseAuth) await signOut(firebaseAuth);
}
