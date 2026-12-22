import { Suspense, useEffect } from 'react';
import { useAuth } from './auth';
import { lastPlace } from './auth/session';
import { firebaseConfigured } from './config/firebase';
import AccountScreens from './features/auth/account_screens';
import AuthFrame from './features/auth/auth_frame';
import AppLoading, { LoadingScreen } from './features/shared/app_loading';
import lazyPage from './utils/lazyPage';

const SignedIn = lazyPage(() => import('./features/workspace/signed_in'));
// Fetched right away, while Firebase still looks up the session.
if (lastPlace()) void SignedIn.load();

function Screen() {
  const { user, loading } = useAuth();
  // Fetched while a visitor types, so logging in changes the page once.
  useEffect(() => { if (!loading && !user) void SignedIn.load(); }, [loading, user]);
  // Firebase needs a moment to say who is here. What this browser remembers decides what to show meanwhile,
  // so a visitor sees the login page at once and someone logged in sees their app taking shape.
  if (user) return <Suspense fallback={<AppLoading />}><SignedIn key={user.uid} user={user} /></Suspense>;
  if (loading && lastPlace()) return <AppLoading />;
  return <AccountScreens />;
}

export default function App() {
  if (!firebaseConfigured) return <AuthFrame>
    <h1>WoodYard</h1>
    <p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p>
  </AuthFrame>;
  return <><Screen /><LoadingScreen /></>;
}
