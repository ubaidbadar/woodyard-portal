/** Stands in for firebase/auth and firebase/app in demo mode: one signed-in owner, or nobody with ?signed-out. */
const signedOut = typeof location !== 'undefined' && location.search.includes('signed-out');
const user = { uid: 'owner', displayName: 'Rehan', email: '923001234567@phone.woodyard.app', providerData: [{ providerId: 'password' }], reload: async () => {}, getIdToken: async () => '' };
const auth = { currentUser: signedOut ? null : user, app: { options: {} } };
const nothing = async () => { throw new Error('Not available in the demo.'); };
export const getApps = () => [];
export const initializeApp = () => ({ options: {} });
export const deleteApp = async () => {};
export const getAuth = () => auth;
export const onIdTokenChanged = (_auth: unknown, next: (user: unknown) => void) => { queueMicrotask(() => next(auth.currentUser)); return () => {}; };
export const signOut = async () => location.assign('/?signed-out');
export const setPersistence = async () => {};
export const browserLocalPersistence = {};
export const browserSessionPersistence = {};
export class GoogleAuthProvider {}
export const EmailAuthProvider = { credential: nothing };
export { nothing as signInWithEmailAndPassword, nothing as signInWithPopup, nothing as sendPasswordResetEmail, nothing as createUserWithEmailAndPassword, nothing as updateProfile,
  nothing as updatePassword, nothing as deleteUser, nothing as linkWithPopup, nothing as reauthenticateWithCredential, nothing as verifyBeforeUpdateEmail };
