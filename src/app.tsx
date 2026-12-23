import { Suspense, useEffect } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from './auth';
import { knownBrowser } from './auth/session';
import { firebaseConfigured } from './config/firebase';
import KeepLogo, { Splash } from './features/start/splash';
import useTrail from './hooks/useTrail';
import lazyPage from './utils/lazyPage';

const SignedIn = lazyPage(() => import('./features/workspace/signed_in'));
const AuthPages = lazyPage(() => import('./features/auth/auth_pages'));
// Fetched while Firebase still looks up who is here.
if (knownBrowser()) void SignedIn.load();
else void AuthPages.load();

/** The logo until it is clear who is here; then either the login pages or the app. */
function Screen() {
  const { user, loading } = useAuth();
  // A reset link from an email works whoever is logged in.
  const resetting = useLocation().pathname === '/new-password';
  // Fetched while a visitor types, so logging in changes the page once.
  useEffect(() => { if (!loading && !user) void SignedIn.load(); }, [loading, user]);
  // And the login while someone works, so logging out is one change too.
  useEffect(() => { if (user) { const timer = window.setTimeout(() => void AuthPages.load(), 4000); return () => window.clearTimeout(timer); } }, [user]);
  if (loading) return <KeepLogo />;
  return <Suspense fallback={<KeepLogo />}>{user && !resetting ? <SignedIn key={user.uid} user={user} /> : <AuthPages />}</Suspense>;
}

export default function App() {
  useTrail();
  if (!firebaseConfigured) return <main className="mx-auto max-w-md space-y-3 p-8">
    <h1>WoodYard</h1>
    <p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p>
    <Splash />
  </main>;
  return <><Screen /><Splash /></>;
}
