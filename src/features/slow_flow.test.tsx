import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, configure, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('firebase/auth', () => import('../test/fake_auth'));
vi.mock('firebase/app', () => import('../test/fake_auth'));
vi.mock('../config/firestore', async () => ({ ...(await import('../test/fake_firestore')), db: {} }));
vi.mock('../config/firebase', async () => { const { getAuth } = await import('../test/fake_auth'); return { firebaseConfigured: true, firebaseAuth: getAuth(), requireAuth: getAuth }; });

import App from '../app';
import { logout } from '../auth/session';
import { slowAuth } from '../test/fake_auth';
import { readFake, resetFake, seedFake, slowFake } from '../test/fake_firestore';

configure({ asyncUtilTimeout: 8000 });
const heading = () => screen.queryByRole('heading', { level: 1 })?.textContent ?? screen.queryByRole('status')?.textContent ?? '(empty)';

beforeEach(async () => { window.scrollTo = vi.fn(); resetFake(); await logout(); slowAuth(40); slowFake(40); });
afterEach(() => { slowAuth(0); slowFake(0); });

/** Answers take time here and new records are refused until saved, like the real servers. */
it('goes from sign-up to the first warehouse without a grey page, an error or a step back', async () => {
  const type = userEvent.setup();
  render(<MemoryRouter><App /></MemoryRouter>);
  await type.click(await screen.findByRole('link', { name: 'Create account' }));
  await type.type(await screen.findByLabelText(/Your name|^Name/), 'Ubaid');
  await type.type(screen.getByRole('textbox', { name: /^Phone/ }), '0311 1112223');
  await type.type(screen.getByRole('textbox', { name: /^Email/ }), 'ubaid@gmail.com');
  await type.type(screen.getByLabelText(/^Password/), 'secret1');

  const seen: string[] = [];
  const watch = new MutationObserver(() => { const now = heading(); if (seen.at(-1) !== now) seen.push(now); });
  watch.observe(document.body, { childList: true, subtree: true, characterData: true });
  await type.click(screen.getByRole('button', { name: 'Create account' }));
  await type.type(await screen.findByLabelText(/Business name/), 'Badar Traders');
  expect(screen.queryByLabelText('Phone')).not.toBeInTheDocument();
  await type.click(screen.getByLabelText(/City/));
  await type.click(await screen.findByRole('button', { name: /Lahore/ }));
  await type.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() => expect(heading()).toBe('Where do you keep the sawdust?'));
  // Whatever still arrives must not change the page.
  await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
  watch.disconnect();
  // The page being left may be noted once before it changes; whether it is depends on timing.
  if (seen[0] === 'Create account') seen.shift();
  expect(seen).toEqual(['Business details', 'Where do you keep the sawdust?']);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
}, 20000);

it('a new Google account is asked for its phone, and only for that', async () => {
  const type = userEvent.setup();
  seedFake('logins/923001234567@phone.woodyard.app', { uid: 'owner', authEmail: 'rehan@gmail.com' });
  render(<MemoryRouter initialEntries={['/create-account']}><App /></MemoryRouter>);
  await type.click(await screen.findByRole('button', { name: 'Sign up with Google' }));
  expect(await screen.findByRole('heading', { name: 'Your phone number' })).toBeInTheDocument();
  expect(screen.getByText('sana@gmail.com')).toBeInTheDocument();
  await type.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Type your phone number.');
  // One account for each phone.
  await type.type(screen.getByLabelText('Phone number'), '0300 1234567');
  await type.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText('This phone already has an account. Log in instead.')).toBeInTheDocument();
  await type.clear(screen.getByLabelText('Phone number'));
  await type.type(screen.getByLabelText('Phone number'), '0311 1112223');
  await type.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByLabelText(/Business name/)).toBeInTheDocument();
  expect(screen.queryByLabelText('Phone')).not.toBeInTheDocument();
  expect(readFake('logins/923111112223@phone.woodyard.app')).toEqual({ uid: 'google', authEmail: 'sana@gmail.com' });
}, 20000);

/** The database was emptied, but Firebase still knows the login. */
it('an email login whose records are gone adds its phone and starts again', async () => {
  const type = userEvent.setup();
  render(<MemoryRouter initialEntries={['/login']}><App /></MemoryRouter>);
  await type.click(await screen.findByRole('radio', { name: 'Email' }));
  await type.type(screen.getByRole('textbox', { name: /Email/ }), 'old@gmail.com');
  await type.type(screen.getByLabelText(/^Password/), 'secret1{Enter}');
  expect(await screen.findByRole('heading', { name: 'Your phone number' })).toBeInTheDocument();
  expect(screen.getByText('You can log in with it too.')).toBeInTheDocument();
  await type.type(screen.getByRole('textbox', { name: /^Phone/ }), '0311 1112223{Enter}');
  expect(await screen.findByLabelText(/Business name/)).toBeInTheDocument();
  expect(readFake('users/u-old@gmail.com')).toEqual({ phone: '0311 1112223' });
  expect(readFake('logins/923111112223@phone.woodyard.app')).toEqual({ uid: 'u-old@gmail.com', authEmail: 'old@gmail.com' });
});
