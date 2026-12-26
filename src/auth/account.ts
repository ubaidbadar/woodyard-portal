import { nameFields, type Names } from '../data/names';
import { createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, getAuth, GoogleAuthProvider, linkWithPopup, reauthenticateWithCredential,
  signOut, updatePassword, updateProfile, verifyBeforeUpdateEmail, type User } from 'firebase/auth';
import { deleteApp, initializeApp } from 'firebase/app';
import { doc, getDoc, getFirestore, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { requireAuth } from '../config/firebase';
import { db } from '../config/firestore';
import { UserError, type Role } from '../data/model';
import { putPhotos } from '../data/photos';
import { parseLogin, phoneMistake, showLogin, signUpMistakes, type SignUp } from './login_id';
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

/** Each phone has one line, `logins/{phone}`: it leads the phone to the email it logs in with, and keeps it to one account. */
const phoneLine = (id: { email: string }) => doc(db, `logins/${id.email}`);
const phoneTaken = async (id: { email: string }) => (await getDoc(phoneLine(id))).exists();
const phoneInUse = () => new UserError('This phone already has an account. Log in instead.', 'phone');

/** The login, then its profile. The phone and the email both open it later. */
export async function createAccount(details: SignUp) {
  for (const [field, mistake] of Object.entries(signUpMistakes(details))) if (mistake) throw new UserError(mistake, field);
  const [phone, email] = [parseLogin(details.phone)!, parseLogin(details.email)!.email];
  await asOneStep(async () => {
    if (await phoneTaken(phone)) throw phoneInUse();
    const { user } = await createUserWithEmailAndPassword(requireAuth(), email, details.password).catch((error: unknown) => {
      throw firebaseErrorCode(error) === 'auth/email-already-in-use' ? new UserError('This email already has an account. Log in instead.', 'email') : error;
    });
    try {
      const name = details.name.trim();
      await updateProfile(user, { displayName: name });
      const shown = showLogin(phone.email);
      const profile = { name, login: shown, phone: shown, email, businesses: {} };
      const batch = writeBatch(db);
      batch.set(doc(db, `users/${user.uid}`), { ...profile, createdAt: serverTimestamp() });
      batch.set(phoneLine(phone), { uid: user.uid, authEmail: email });
      await batch.commit();
      rememberProfile(user.uid, profile);
    } catch (error) {
      // Half an account would keep its email from ever signing up again.
      await deleteUser(user).catch(() => {});
      throw error;
    }
  });
}

/** For an account without a phone number, such as one made with Google. */
export async function addPhone(text: string) {
  const mistake = phoneMistake(text);
  if (mistake) throw new UserError(mistake, 'phone');
  const user = current();
  const phone = parseLogin(text)!;
  if (await phoneTaken(phone)) throw phoneInUse();
  const batch = writeBatch(db);
  // Merged, not updated: a login can outlive its record.
  batch.set(doc(db, `users/${user.uid}`), { phone: showLogin(phone.email) }, { merge: true });
  batch.set(phoneLine(phone), { uid: user.uid, authEmail: user.email });
  await batch.commit();
}

const expenseTypes = [
  ['truck', 'Truck rent', 'ٹرک کرایہ'], ['cash', 'Diesel', 'ڈیزل'], ['warehouse', 'Warehouse rent', 'گودام کرایہ'], ['receipt', 'Sacks', 'بوری'],
  ['tea', 'Tea and food', 'چائے پانی'], ['edit', 'Repair', 'مرمت'], ['trend', 'Electricity', 'بجلی'],
] as const;

export interface NewBusiness { name: string; phone: string; city: Names; officeAddress: string; logoPhotoId: string | null }

/** One business per owner. Everything it starts with is one batch, so it is never half made. */
export async function createBusiness(details: NewBusiness, me: { name: string; login: string }): Promise<string> {
  const { uid } = current();
  if (!navigator.onLine) throw new UserError('Connect to the internet to create your business.');
  const profile = (await getDoc(doc(db, `users/${uid}`))).data();
  const mine = Object.values((profile?.businesses ?? {}) as Record<string, { role?: string }>);
  if (mine.some((business) => business.role === 'Owner')) throw new UserError('You already have a business.');
  const name = details.name.trim();
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const base = `businesses/${id}`;
  const batch = writeBatch(db);
  batch.set(doc(db, base), {
    name, ownerUid: uid, kgPerMunn: 40, cityId: 'first', phone: details.phone.trim(), officeAddress: details.officeAddress.trim(), cash: 0, entryCount: 0,
    photoCount: details.logoPhotoId ? 1 : 0, settings: {}, logoPhotoId: details.logoPhotoId, onboardingSkipped: false, createdAt: serverTimestamp(),
  });
  putPhotos(batch, base, [details.logoPhotoId]);
  batch.set(doc(db, `${base}/staff/${uid}`), { name: me.name, login: me.login, role: 'Owner', warehouseIds: [], permissions: [] });
  batch.set(doc(db, `${base}/cities/first`), { ...nameFields(details.city), hidden: false, createdAt: serverTimestamp() });
  expenseTypes.forEach(([key, english, urdu], order) => batch.set(doc(db, `${base}/expenseTypes/${key}`), { name: english, urdu, icon: key, shown: true, order }));
  ([['munn', 'Munn', 40], ['kg', 'Kg', 1], ['sack', 'Sack', 20], ['ton', 'Ton', 1000]] as const)
    .forEach(([key, unit, kg]) => batch.set(doc(db, `${base}/units/${key}`), { name: unit, kg, main: key === 'munn' }));
  batch.set(doc(db, `users/${uid}`), { businesses: { [id]: { name, role: 'Owner', detail: '', cityId: 'first', kgPerMunn: 40, logoPhotoId: details.logoPhotoId } } }, { merge: true });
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
    const used = () => new UserError('Someone already uses this phone or email.', 'login');
    if (id.phone && await phoneTaken(id)) throw used();
    const { user } = await createUserWithEmailAndPassword(auth, id.email, password).catch((error: unknown) => {
      if (firebaseErrorCode(error) === 'auth/email-already-in-use') throw used();
      throw error;
    });
    await setDoc(doc(getFirestore(second), `users/${user.uid}`), {
      name: name.trim(), login: showLogin(id.email), createdAt: serverTimestamp(),
      businesses: { [business.id]: { name: business.name, role, detail: `Staff · ${role}`, logoPhotoId: business.logoPhotoId } },
    });
    // Keeps this phone from signing up again as an owner.
    if (id.phone) await setDoc(doc(getFirestore(second), `logins/${id.email}`), { uid: user.uid, authEmail: id.email });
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
  batch.set(doc(db, `users/${user.uid}`), { pendingEmail: mail.email }, { merge: true });
  batch.set(phoneLine(phone), { uid: user.uid, authEmail: mail.email });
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
export async function deleteAccount(password: string) {
  const user = current();
  if (user.email && hasPassword(user)) await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const profile = (await getDoc(doc(db, `users/${user.uid}`))).data();
  const phone = parseLogin(String(profile?.phone || profile?.login || ''));
  const batch = writeBatch(db);
  // Staff made long ago have no line.
  if (phone?.phone && await phoneTaken(phone)) batch.delete(phoneLine(phone));
  batch.delete(doc(db, `users/${user.uid}`));
  await batch.commit();
  await deleteUser(user).catch((error: unknown) => recentLogin(error, 'delete the account'));
}
