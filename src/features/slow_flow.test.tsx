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
import { resetFake, slowFake } from '../test/fake_firestore';

configure({ asyncUtilTimeout: 8000 });
const heading = () => screen.queryByRole('heading', { level: 1 })?.textContent ?? screen.queryByRole('status')?.textContent ?? '(empty)';

beforeEach(async () => { window.scrollTo = vi.fn(); resetFake(); await logout(); slowAuth(40); slowFake(40); });
afterEach(() => { slowAuth(0); slowFake(0); });

/** Answers take time here and new records are refused until saved, like the real servers. */
it('goes from sign-up to the first labourer without a grey page, an error or a step back', async () => {
  const type = userEvent.setup();
  render(<MemoryRouter><App /></MemoryRouter>);
  await type.click(await screen.findByRole('link', { name: 'Create account' }));
  await type.type(await screen.findByLabelText(/Your name|^Name/), 'Ubaid');
  await type.type(screen.getByRole('textbox', { name: /^Phone/ }), '0311 1112223');
  await type.type(screen.getByLabelText(/^Password/), 'secret1');

  const seen: string[] = [];
  const watch = new MutationObserver(() => { const now = heading(); if (seen.at(-1) !== now) seen.push(now); });
  watch.observe(document.body, { childList: true, subtree: true, characterData: true });
  await type.click(screen.getByRole('button', { name: 'Create account' }));
  await type.type(await screen.findByLabelText(/Business name/), 'Badar Traders');
  expect(screen.getByLabelText('Phone')).toHaveValue('0311 1112223');
  await type.click(screen.getByLabelText(/City/));
  await type.click(await screen.findByRole('button', { name: /Lahore/ }));
  await type.click(screen.getByRole('button', { name: 'Next' }));
  await waitFor(() => expect(heading()).toBe('Who works for you?'));
  // Whatever still arrives must not change the page.
  await act(() => new Promise((resolve) => setTimeout(resolve, 300)));
  watch.disconnect();
  // The page being left may be noted once before it changes; whether it is depends on timing.
  if (seen[0] === 'Create account') seen.shift();
  expect(seen).toEqual(['Your business', 'Who works for you?']);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
}, 20000);
