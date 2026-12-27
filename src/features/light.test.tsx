import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, configure, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('firebase/auth', () => import('../test/fake_auth'));
vi.mock('firebase/app', () => import('../test/fake_auth'));
vi.mock('../config/firestore', () => ({ db: {} }));
vi.mock('../config/firebase', async () => { const { getAuth } = await import('../test/fake_auth'); return { firebaseConfigured: true, firebaseAuth: getAuth(), requireAuth: getAuth }; });

import type { User } from 'firebase/auth';
import { seedDemo } from '../test/demo_data';
import { drawnBy } from '../test/drawn';
import { resetFake } from '../test/fake_firestore';
import SignedIn from './workspace/signed_in';

configure({ asyncUtilTimeout: 5000 });
const user = { uid: 'owner', displayName: 'Rehan', email: '923001234567@phone.woodyard.app', providerData: [{ providerId: 'password' }] } as User;
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><SignedIn user={user} /></MemoryRouter>);

beforeEach(async () => {
  window.scrollTo = vi.fn();
  resetFake();
  await seedDemo();
});

/**
 * How many elements a page may be built from: what it needs today and a little room. One that goes over has usually got
 * a box around one thing (put the class on the thing itself) or draws a list to its end (use LongList).
 */
it.each([
  ['/', 146], ['/stock-ins', 92], ['/more', 70], ['/workshops', 92], ['/workshops/ali', 82], ['/people', 94], ['/warehouses', 86], ['/day-book', 104], ['/balances', 101],
  ['/trucks', 150], ['/expenses', 100], ['/stock-in', 116], ['/send-truck', 118], ['/money-out', 78], ['/expense', 79], ['/people/new', 86], ['/settings', 156],
])('%s is built from few elements', async (path, most) => {
  open(path);
  await screen.findAllByRole('heading', { level: 1 });
  await waitFor(() => expect(document.querySelector('.skeleton')).toBeNull());
  await new Promise((done) => setTimeout(done, 100));
  const icons = document.querySelectorAll('svg *').length;
  // The shapes of an icon do not count: the build joins them into one (see build/one_path_icons.ts).
  expect(document.body.querySelectorAll('*').length - icons).toBeLessThanOrEqual(most);
});

it('one more digit draws its own box, the totals and the button; not the other rows or the page', async () => {
  const type = userEvent.setup();
  const over: string[] = [];
  for (const [path, box, most] of [['/stock-in', 'Ali Workshop, Kg', 23], ['/send-truck', 'Truck number', 21], ['/money-out?person=ali', 'Amount', 12], ['/expense', /^Amount/, 17], ['/people/new', /^Name/, 10]] as const) {
    open(path);
    const field = await screen.findByLabelText(box);
    await type.type(field, '4');
    const drawn = await drawnBy(() => type.type(field, '5'));
    if (!drawn.length || drawn.length > most) over.push(`${path} ${drawn.length}: ${drawn.join(' ')}`);
    cleanup();
  }
  expect(over.join('\n')).toBe('');
});

it('a tap draws what it changes; not the page around it', async () => {
  const type = userEvent.setup();
  const over: string[] = [];
  for (const [path, name, most] of [['/workshops', 'Sort by', 9], ['/workshops', 'You owe', 21], ['/workshops/ali', 'More', 9], ['/people', /^Buyers/, 22], ['/stock-in', 'Munn', 43], ['/stock-in', /^To warehouse/, 6],
    ['/send-truck', 'Munn', 34], ['/money-out', 'Advance', 20], ['/money-out', /^Paid by/, 8], ['/balances', /give/i, 41], ['/stock-ins', /^Dates/, 56]] as const) {
    open(path);
    await screen.findAllByRole('heading', { level: 1 });
    await waitFor(() => expect(document.querySelector('.skeleton')).toBeNull());
    await new Promise((done) => setTimeout(done, 50));
    const target = [...screen.queryAllByRole('button', { name }), ...screen.queryAllByRole('radio', { name })][0]!;
    const drawn = await drawnBy(() => type.click(target));
    if (!drawn.length || drawn.length > most) over.push(`${path} ${name}: ${drawn.length}: ${drawn.join(' ')}`);
    cleanup();
  }
  expect(over.join('\n')).toBe('');
});
