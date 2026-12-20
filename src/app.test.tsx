import { describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import App from './app';

vi.mock('./config/firebase', () => ({ firebaseConfigured: false, firebaseAuth: null, firestore: null }));
vi.mock('./auth/session', async () => {
  const { createStore } = await import('./utils/store');
  return { sessionStore: createStore({ user: null, loading: false }), logout: vi.fn(), validateSession: vi.fn(), login: vi.fn(), loginGoogle: vi.fn(), resetPassword: vi.fn() };
});

describe('WoodYard portal', () => {
  it('shows a setup message instead of crashing when Firebase is missing', () => {
    render(<StrictMode><App /></StrictMode>);
    expect(screen.getByRole('heading', { name: 'WoodYard' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('not connected to Firebase');
  });
});
