import { lazy, Suspense } from 'react';
import { useAuth } from './auth';
import { wasLoggedIn } from './auth/session';
import { firebaseConfigured } from './config/firebase';
import AuthFrame from './features/auth/auth_frame';
import AppLoading from './features/shared/app_loading';

const loadAccount = () => import('./features/auth/account_screens');
const loadSignedIn = () => import('./features/workspace/signed_in');
// Fetched right away, while Firebase still looks up the session.
void (wasLoggedIn() ? loadSignedIn() : loadAccount()).catch(() => { /* Tried again when it is shown. */ });
const Account = lazy(loadAccount);
const SignedIn = lazy(loadSignedIn);

export default function App() {
  const { user, loading } = useAuth();
  if (!firebaseConfigured) return <AuthFrame>
    <h1>WoodYard</h1>
    <p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p>
  </AuthFrame>;
  // Firebase needs a moment to say who is here. What this browser remembers decides what to show meanwhile,
  // so a visitor sees the login page at once and someone logged in sees the app taking shape.
  if (user || (loading && wasLoggedIn())) return <Suspense fallback={<AppLoading />}>
    {user ? <SignedIn key={user.uid} user={user} /> : <AppLoading />}
  </Suspense>;
  return <Suspense fallback={<AuthFrame>{null}</AuthFrame>}><Account /></Suspense>;
}
