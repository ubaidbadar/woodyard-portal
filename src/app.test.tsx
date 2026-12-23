import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import type { User } from 'firebase/auth';
import { act, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import App from './app';
import { sessionStore } from './auth/session';

const mocks = vi.hoisted(() => ({ configured: true, known: false }));
vi.mock('./config/firebase', () => ({ get firebaseConfigured() { return mocks.configured; }, firebaseAuth: null }));
vi.mock('./auth/session', async () => {
  const { createStore } = await import('./utils/store');
  return { sessionStore: createStore({ user: null, loading: false }), knownBrowser: () => mocks.known, logout: vi.fn(), validateSession: async () => {}, login: vi.fn(), loginGoogle: vi.fn(), resetPassword: vi.fn() };
});
vi.mock('./features/workspace/signed_in', () => ({ default: () => <h1>Home</h1> }));

const Where = () => <output>{useLocation().pathname}</output>;
const open = (path = '/') => render(<MemoryRouter initialEntries={[path]}><App /><Where /></MemoryRouter>);
const loggedIn = { user: { uid: 'u' } as User, loading: false };

describe('WoodYard portal', () => {
  beforeEach(() => { mocks.configured = true; mocks.known = false; sessionStore.set({ user: null, loading: true }); });
  it('shows only the logo until it is known whether someone is logged in', async () => {
    open('/people');
    expect(screen.getByRole('status', { name: 'Loading…' })).toBeInTheDocument();
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    act(() => sessionStore.set(loggedIn));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('status', { name: 'Loading…' })).not.toBeInTheDocument());
    expect(screen.getByText('/people')).toBeInTheDocument();
  });
  it('sends a new visitor to Welcome, and a browser that has been used before to Log in', async () => {
    sessionStore.set({ user: null, loading: false });
    const first = open('/');
    expect(await screen.findByText('/welcome')).toBeInTheDocument();
    first.unmount();
    mocks.known = true;
    open('/');
    expect(await screen.findByText('/login')).toBeInTheDocument();
  });
  it('asks for the login on any page of the business', async () => {
    sessionStore.set({ user: null, loading: false });
    open('/reports/stock');
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('/login')).toBeInTheDocument();
  });
  it('shows a setup message instead of crashing when Firebase is missing', () => {
    mocks.configured = false;
    render(<StrictMode><MemoryRouter><App /></MemoryRouter></StrictMode>);
    expect(screen.getByRole('heading', { name: 'WoodYard' })).toBeInTheDocument();
    expect(screen.getByText(/not connected to Firebase/)).toBeInTheDocument();
  });
});
