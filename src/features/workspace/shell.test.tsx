import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { User } from 'firebase/auth';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { seedDemo } from '../../test/demo_data';
import { resetFake } from '../../test/fake_firestore';
import SignedIn from './signed_in';

vi.mock('firebase/firestore', () => import('../../test/fake_firestore'));
vi.mock('firebase/auth', () => import('../../test/fake_auth'));
vi.mock('firebase/app', () => import('../../test/fake_auth'));
vi.mock('../../config/firestore', () => ({ db: {} }));
vi.mock('../../config/firebase', async () => { const { getAuth } = await import('../../test/fake_auth'); return { firebaseConfigured: true, firebaseAuth: getAuth(), requireAuth: getAuth }; });

const user = { uid: 'owner', displayName: 'Rehan', email: '923001234567@phone.woodyard.app', providerData: [{ providerId: 'password' }] } as User;
const resize = async (width: number) => {
  window.innerWidth = width;
  await act(async () => { window.dispatchEvent(new Event('resize')); await new Promise((done) => requestAnimationFrame(done)); });
};
const left = () => within(screen.getByRole('region', { name: 'Menu' }));
const right = () => within(screen.getByRole('main'));

beforeEach(async () => {
  window.scrollTo = vi.fn();
  resetFake();
  await seedDemo();
});
afterEach(() => { window.innerWidth = 390; });

it('a wide window keeps the list on the left and opens its items beside it', async () => {
  const type = userEvent.setup();
  render(<MemoryRouter initialEntries={['/workshops']}><SignedIn user={user} /></MemoryRouter>);
  await screen.findByRole('heading', { name: 'Workshops' });
  await resize(1280);
  // Nothing chosen yet: the first one is open, and its row is marked.
  expect(await right().findByRole('heading', { name: 'Ali Workshop' })).toBeInTheDocument();
  expect(left().getByRole('link', { name: /Ali Workshop/ })).toHaveAttribute('aria-current', 'true');
  await type.click(left().getByRole('link', { name: /Hamid Furniture/ }));
  expect(await right().findByRole('heading', { name: 'Hamid Furniture' })).toBeInTheDocument();
  expect(left().getByRole('heading', { name: 'Workshops' })).toBeInTheDocument();
  // A form opens on the right too; the list and the floating bar stay.
  await type.click(right().getByRole('link', { name: 'Give advance' }));
  expect(await right().findByRole('heading', { name: 'Payment' })).toBeInTheDocument();
  expect(left().getByRole('navigation', { name: 'Menu' })).toBeInTheDocument();
  // Workshops is a tab, so it has no way back; People has, and it goes to More.
  expect(left().queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  await type.click(left().getByRole('link', { name: 'More' }));
  await type.click(await left().findByRole('link', { name: 'People' }));
  await type.click(await left().findByRole('button', { name: 'Back' }));
  expect(await left().findByRole('heading', { name: 'More' })).toBeInTheDocument();
});

it('a phone shows one page at a time', async () => {
  render(<MemoryRouter initialEntries={['/workshops/ali']}><SignedIn user={user} /></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: 'Ali Workshop' })).toBeInTheDocument();
  expect(screen.queryByRole('heading', { name: 'Workshops' })).not.toBeInTheDocument();
});
