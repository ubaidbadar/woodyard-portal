import { useAuth } from './auth';
import { firebaseConfigured } from './config/firebase';
import LoginScreen from './features/auth/login_screen';
import { lazy, Suspense } from 'react';
const Portal = lazy(() => import('./features/portal/portal'));
import { Card } from './ui';

export default function App() {
  const { user, loading } = useAuth();
  if (!firebaseConfigured) return <main className="grid min-h-dvh place-items-center bg-canvas p-4">
    <Card className="max-w-md space-y-3"><h1 className="h2">WoodYard</h1><p role="status">The portal is not connected to Firebase yet. Set the Firebase web app configuration to continue.</p></Card>
  </main>;
  if (loading) return <main className="grid min-h-dvh place-items-center"><p role="status">Loading WoodYard…</p></main>;
  return user ? <Suspense fallback={<main className="grid min-h-dvh place-items-center"><p role="status">Loading business…</p></main>}><Portal key={user.uid} user={user} /></Suspense> : <LoginScreen />;
}
