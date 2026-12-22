import { lazy, Suspense } from 'react';
import { useAuth } from './auth';
import { firebaseConfigured } from './config/firebase';
import AuthFrame from './features/auth/auth_frame';
import Loading from './features/shared/loading';

const Account = lazy(() => import('./features/auth/account_screens'));
const SignedIn = lazy(() => import('./features/workspace/signed_in'));

export default function App() {
  const { user, loading } = useAuth();
  if (!firebaseConfigured) return <AuthFrame>
    <h1>WoodYard</h1>
    <p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p>
  </AuthFrame>;
  if (loading) return <Loading shape="start" />;
  return <Suspense fallback={<Loading shape="start" />}>
    {user ? <SignedIn key={user.uid} user={user} /> : <Account />}
  </Suspense>;
}
