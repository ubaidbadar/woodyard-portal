import { useAuth } from './auth';
import { firebaseConfigured } from './config/firebase';
import { lazy, Suspense } from 'react';
import AuthFrame from './features/shared/auth_frame';
import Loading from './features/shared/loading';

const LoginScreen = lazy(() => import('./features/auth/login_screen'));
const Portal = lazy(() => import('./features/portal/portal'));

export default function App() {
  const { user, loading } = useAuth();
  if (!firebaseConfigured) return <AuthFrame>
    <h1>WoodYard</h1>
    <p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p>
  </AuthFrame>;
  if (loading) return <Loading shape="start" />;
  return <Suspense fallback={<Loading shape="start" />}>
    {user ? <Portal key={user.uid} user={user} /> : <LoginScreen />}
  </Suspense>;
}
