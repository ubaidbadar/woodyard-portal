import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('firebase/auth', () => import('../test/fake_auth'));
vi.mock('firebase/app', () => import('../test/fake_auth'));
vi.mock('../config/firestore', () => ({ db: {} }));
vi.mock('../config/firebase', async () => { const { getAuth } = await import('../test/fake_auth'); return { firebaseConfigured: true, firebaseAuth: getAuth(), requireAuth: getAuth }; });

import type { User } from 'firebase/auth';
import { setLanguage } from '../i18n/language';
import { seedDemo } from '../test/demo_data';
import { readFake, resetFake, seedFake } from '../test/fake_firestore';
import SignedIn from './workspace/signed_in';

const user = { uid: 'owner', displayName: 'Rehan', email: '923001234567@phone.woodyard.app' } as User;
const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><SignedIn user={user} /></MemoryRouter>);
const main = () => within(screen.getByRole('main'));

beforeEach(async () => {
  window.scrollTo = vi.fn();
  resetFake();
  await seedDemo();
});

describe('the portal, page by page', () => {
  it('opens the only business and shows its totals', async () => {
    open('/');
    expect(await screen.findByRole('heading', { name: /Home/ })).toBeInTheDocument();
    expect(main().getByText('Rs 307,100')).toBeInTheDocument();
    expect(await main().findByRole('button', { name: 'Truck LES-4521' })).toBeInTheDocument();
  });

  it('saves a stock in: says what is missing, then takes the message away once it is chosen', async () => {
    const type = userEvent.setup();
    open('/stock-in');
    const before = readFake('businesses/demo/warehouses/lhr')!.stockKg as number;
    await type.click(await screen.findByRole('button', { name: 'Lahore' }));
    await type.click(screen.getAllByRole('button', { name: 'Save stock in' })[0]!);
    expect((await screen.findAllByText('Choose at least one labourer')).length).toBeGreaterThan(0);
    await type.click(screen.getByRole('button', { name: 'Choose' }));
    await type.click(await screen.findByRole('button', { name: /Bashir/ }));
    expect(screen.queryByText('Choose at least one labourer')).not.toBeInTheDocument();
    await type.click(screen.getByRole('button', { name: 'Done' }));
    await type.click(screen.getByRole('button', { name: 'Choose workshop' }));
    await type.click(await screen.findByRole('button', { name: /Ali Workshop/ }));
    await type.type(await screen.findByLabelText('Munn'), '10');
    expect(main().getAllByText('Rs 3,500').length).toBeGreaterThan(0);
    await type.click(screen.getAllByRole('button', { name: 'Save stock in' })[0]!);
    await waitFor(() => expect(readFake('businesses/demo/warehouses/lhr')!.stockKg).toBe(before + 400));
  });

  it('hides money and buttons a staff member has no permission for', async () => {
    seedFake('businesses/demo/staff/owner', { name: 'Imran', role: 'Assistant', permissions: ['AddStockIn'], cities: ['Kasur'] });
    open('/');
    expect(await screen.findByText(/Some things are hidden for you/)).toBeInTheDocument();
    expect(screen.queryByText('Rs 307,100')).not.toBeInTheDocument();
    expect(main().getByRole('link', { name: 'Stock in' })).toBeInTheDocument();
    expect(main().queryByRole('link', { name: 'Send truck' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Balances' })).not.toBeInTheDocument();
    expect(main().queryByText('Rs 156,000')).not.toBeInTheDocument();
  });

  it('turns to Urdu, right to left', async () => {
    open('/balances');
    await screen.findByRole('heading', { name: 'Balances' });
    await act(() => setLanguage(true));
    expect(await screen.findByRole('heading', { name: 'حساب' })).toBeInTheDocument();
    expect(document.documentElement.dir).toBe('rtl');
    await act(() => setLanguage(false));
  });

  it.each(['/warehouses', '/workshops/ali', '/people/madina', '/reports', '/reports/stock', '/reports/business', '/day-book', '/slips', '/reminders', '/search?q=ali', '/send-truck', '/payment',
    '/wages/bilal', '/expense', '/move-stock', '/correct-stock', '/people/new', '/workshops/ali/edit', '/warehouses/lhr/edit', '/settings', '/settings/staff', '/settings/staff/new', '/settings/staff/imran',
    '/settings/units', '/settings/cities', '/settings/rates', '/settings/expense-types', '/settings/backup', '/settings/history'])('opens %s', async (path) => {
    open(path);
    expect(await screen.findByRole('heading', { level: 1 }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
