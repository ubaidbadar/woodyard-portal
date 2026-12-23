import { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, getAuth, GoogleAuthProvider, linkWithPopup, reauthenticateWithCredential,
  signOut, updatePassword, updateProfile, verifyBeforeUpdateEmail, type User } from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { requireAuth } from '../config/firebase';
import { db } from '../config/firestore';
import { UserError, type Role } from '../data/model';
import { putPhotos } from '../data/photos';
import { showLogin, parseLogin } from './login_id';
import { asOneStep, rememberProfile } from './session';
import { firebaseErrorCode } from './firebase_error';

/** Account changes, written the same way as the Android app's FirebaseAuthRepository. */
function current(): User {
  const user = requireAuth().currentUser;
  if (!user) throw new UserError('Log in again first.');
  return user;
}
function recentLogin(error: unknown, what: string): never {
  if (firebaseErrorCode(error) === 'auth/requires-recent-login') throw new UserError(`For safety, log out and log in again, then ${what}.`);
  throw error;
}

/** With a phone number or with an email. */
export async function createAccount({ name, phone, email, password }: { name: string; phone?: string; email?: string; password: string }) {
  if (!name.trim()) throw new UserError('Type a name', 'name');
  const id = parseLogin(phone ?? email ?? '');
  if (phone !== undefined && !id?.phone) throw new UserError('Type a phone number like 0300 1234567.', 'phone');
  if (phone === undefined && (!id || id.phone)) throw new UserError('Type an email like name@gmail.com.', 'email');
  if (password.length < 6) throw new UserError('At least 6 letters or numbers.', 'password');
  await asOneStep(() => makeAccount(name.trim(), id!, password));
}

/** The login, then its profile; a phone also gets its own line, which keeps it to one account. */
async function makeAccount(name: string, id: { email: string; phone: boolean }, password: string) {
  const taken = () => new UserError(`This ${id.phone ? 'phone' : 'email'} already has an account. Log in instead.`, id.phone ? 'phone' : 'email');
  if (id.phone && (await getDoc(doc(db, 'logins', id.email))).exists()) throw taken();
  let user: User;
  try { user = (await createUserWithEmailAndPassword(requireAuth(), id.email, password)).user; }
  catch (error) { throw firebaseErrorCode(error) === 'auth/email-already-in-use' ? taken() : error; }
  await updateProfile(user, { displayName: name });
  const login = showLogin(id.email);
  const profile = { name, login, phone: id.phone ? login : '', email: id.phone ? '' : id.email, businesses: {} };
  const batch = writeBatch(db);
  batch.set(doc(db, `users/${user.uid}`), { ...profile, createdAt: serverTimestamp() });
  if (id.phone) batch.set(doc(db, `logins/${id.email}`), { uid: user.uid, authEmail: id.email });
  await batch.commit();
  rememberProfile(user.uid, profile);
}

const expenseTypes = [
  ['truck', 'Truck rent', 'ٹرک کرایہ'], ['cash', 'Diesel', 'ڈیزل'], ['warehouse', 'Warehouse rent', 'گودام کرایہ'], ['receipt', 'Sacks', 'بوری'],
  ['tea', 'Tea and food', 'چائے پانی'], ['edit', 'Repair', 'مرمت'], ['trend', 'Electricity', 'بجلی'],
] as const;

export interface NewBusiness { name: string; phone: string; city: string; officeAddress: string; logoPhotoId: string | null }

/** One business per owner. Everything it starts with is one batch, so it is never half made. */
export async function createBusiness(details: NewBusiness, me: { name: string; login: string }): Promise<string> {
  const { uid } = current();
  if (!navigator.onLine) throw new UserError('Connect to the internet to create your business.');
  const profile = (await getDoc(doc(db, `users/${uid}`))).data();
  const mine = Object.values((profile?.businesses ?? {}) as Record<string, { role?: string }>);
  if (mine.some((business) => business.role === 'Owner')) throw new UserError('You already have a business.');
  const name = details.name.trim();
  const city = details.city.trim();
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const base = `businesses/${id}`;
  const batch = writeBatch(db);
  batch.set(doc(db, base), {
    name, ownerUid: uid, kgPerMunn: 40, city, phone: details.phone.trim(), officeAddress: details.officeAddress.trim(), cash: 0, entryCount: 0,
    photoCount: details.logoPhotoId ? 1 : 0, settings: {}, logoPhotoId: details.logoPhotoId, onboardingSkipped: false, createdAt: serverTimestamp(),
  });
  putPhotos(batch, base, [details.logoPhotoId]);
  batch.set(doc(db, `${base}/staff/${uid}`), { name: me.name, login: me.login, role: 'Owner', warehouseIds: [], permissions: [] });
  batch.set(doc(db, `${base}/cities/first`), { name: city, nameLower: city.toLowerCase(), hidden: false, createdAt: serverTimestamp() });
  expenseTypes.forEach(([key, english, urdu], order) => batch.set(doc(db, `${base}/expenseTypes/${key}`), { name: english, urdu, icon: key, shown: true, order }));
  ([['munn', 'Munn', 40], ['kg', 'Kg', 1], ['sack', 'Sack', 20], ['ton', 'Ton', 1000]] as const)
    .forEach(([key, unit, kg]) => batch.set(doc(db, `${base}/units/${key}`), { name: unit, kg, main: key === 'munn' }));
  batch.set(doc(db, `users/${uid}`), { businesses: { [id]: { name, role: 'Owner', detail: `Owner · ${city}`, kgPerMunn: 40, logoPhotoId: details.logoPhotoId } } }, { merge: true });
  await batch.commit();
  return id;
}

/** Makes a login for a staff member in a second Firebase app, so the owner stays logged in here. */
export async function createStaffLogin(login: string, password: string, name: string, business: { id: string; name: string; logoPhotoId: string | null }, role: Role) {
  const id = parseLogin(login);
  if (!id) throw new UserError('Type a phone number like 0300 1234567, or an email.', 'login');
  if (password.length < 6) throw new UserError('At least 6 letters or numbers.', 'password');
  const second = initializeApp(requireAuth().app.options, `staff-${Date.now()}`);
  try {
    const auth = getAuth(second);
    const { user } = await createUserWithEmailAndPassword(auth, id.email, password).catch((error: unknown) => {
      if (firebaseErrorCode(error) === 'auth/email-already-in-use') throw new UserError('An account with this phone or email already exists. Log in instead.', 'login');
      throw error;
    });
    await setDoc(doc(getFirestore(second), `users/${user.uid}`), {
      name: name.trim(), login: showLogin(id.email), createdAt: serverTimestamp(),
      businesses: { [business.id]: { name: business.name, role, detail: `Staff · ${role}`, logoPhotoId: business.logoPhotoId } },
    });
    await signOut(auth);
    return { uid: user.uid, login: showLogin(id.email) };
  } finally {
    await deleteApp(second);
  }
}

export async function changePassword(password: string) {
  if (password.length < 6) throw new UserError('At least 6 letters or numbers.', 'password');
  await updatePassword(current(), password).catch((error: unknown) => recentLogin(error, 'change the password'));
}

/** Firebase changes the sign-in email only after its link is opened; logins/{phone} then points the phone to it. */
export async function addEmail(email: string, login: string) {
  const user = current();
  const phone = parseLogin(login);
  const mail = parseLogin(email);
  if (!phone?.phone) throw new UserError('You already log in with an email.', 'email');
  if (!mail || mail.phone) throw new UserError('Type an email like name@gmail.com.', 'email');
  await verifyBeforeUpdateEmail(user, mail.email).catch((error: unknown) => recentLogin(error, 'add the email'));
  const batch = writeBatch(db);
  batch.update(doc(db, `users/${user.uid}`), { pendingEmail: mail.email });
  batch.set(doc(db, `logins/${phone.email}`), { uid: user.uid, authEmail: mail.email });
  await batch.commit();
}

export async function connectGoogle() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await linkWithPopup(current(), provider).catch((error: unknown) => {
    if (firebaseErrorCode(error) === 'auth/credential-already-in-use') throw new UserError('This Google account already has its own WoodYard account.');
    throw error;
  });
}

export const hasPassword = (user: User) => user.providerData.some((provider) => provider.providerId === 'password');
export const hasGoogle = (user: User) => user.providerData.some((provider) => provider.providerId === 'google.com');

/** Business records stay with the business. */
export async function deleteAccount(password: string, login: string) {
  const user = current();
  if (user.email && hasPassword(user)) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const phone = parseLogin(login);
  const batch = writeBatch(db);
  if (phone?.phone) batch.delete(doc(db, `logins/${phone.email}`));
  batch.delete(doc(db, `users/${user.uid}`));
  await batch.commit();
  await deleteUser(user).catch((error: unknown) => recentLogin(error, 'delete the account'));
}
