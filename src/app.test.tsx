import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import type { User } from 'firebase/auth';
import { act, render, screen } from '@testing-library/react';
import App from './app';
import { sessionStore } from './auth/session';

const mocks = vi.hoisted(() => ({ configured: true, place: null as 'app' | 'setup' | null }));
vi.mock('./config/firebase', () => ({ get firebaseConfigured() { return mocks.configured; }, firebaseAuth: null }));
vi.mock('./auth/session', async () => {
  const { createStore } = await import('./utils/store');
  return { sessionStore: createStore({ user: null, loading: false }), lastPlace: () => mocks.place, logout: vi.fn(), validateSession: async () => {}, login: vi.fn(), loginGoogle: vi.fn(), resetPassword: vi.fn() };
});

vi.mock('./features/auth/account_screens', () => ({ default: () => <h1>Log in</h1> }));
vi.mock('./features/workspace/signed_in', () => ({ default: () => <h1>Home</h1> }));

describe('WoodYard portal', () => {
  beforeEach(() => { mocks.configured = true; mocks.place = null; sessionStore.set({ user: null, loading: true }); });
  it('shows a new visitor the login page, not grey records, while Firebase looks up the session', async () => {
    render(<App />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
  });
  it('shows someone who was logged in the app taking shape, never the login page', async () => {
    mocks.place = 'app';
    render(<App />);
    expect(screen.getByRole('status', { name: 'Loading…' })).toBeInTheDocument();
    expect(screen.queryByText('Log in')).not.toBeInTheDocument();
    act(() => sessionStore.set({ user: { uid: 'u' } as User, loading: false }));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
  });
  it('shows a setup message instead of crashing when Firebase is missing', () => {
    mocks.configured = false;
    render(<StrictMode><App /></StrictMode>);
    expect(screen.getByRole('heading', { name: 'WoodYard' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('not connected to Firebase');
  });
});
