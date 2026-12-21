import { getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const options = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseConfigured = Object.values(options).every(Boolean);
const app = firebaseConfigured ? getApps()[0] ?? initializeApp(options) : null;
export const firebaseAuth = app ? getAuth(app) : null;

export function requireAuth() {
  if (!firebaseAuth) throw new Error('WoodYard Firebase is not configured.');
  return firebaseAuth;
}
