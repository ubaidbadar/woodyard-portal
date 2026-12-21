import { MemoryRouter, createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { User } from 'firebase/auth';
import Portal from './portal';

const mocked = vi.hoisted(() => ({ pending: false, logout: vi.fn(), role: 'Owner', reads: [] as string[] }));
vi.mock('../../auth', () => ({ logout: mocked.logout }));
vi.mock('../../hooks/useFirebaseDocument', () => ({
  default: (path: string | null) => {
    if (mocked.pending) return { loading: true, refetch: vi.fn() };
    const data = path?.startsWith('users/') ? { name: 'Rehan', businesses: { yard: { name: 'Test Yard', role: 'Owner' } } }
      : path?.includes('/staff/') ? { role: mocked.role }
      : path === 'businesses/yard' ? { name: 'Test Yard', ownerUid: 'uid', cash: 7500, kgPerMunn: 40 } : undefined;
    if (path) mocked.reads.push(path);
    return { data, loading: false, refetch: vi.fn() };
  },
}));
vi.mock('../../hooks/useFirebaseCollection', () => ({
  default: (path: string | null) => {
    if (path) mocked.reads.push(path);
    const data = path?.endsWith('/warehouses') ? [{ id: 'w', name: 'Main warehouse', city: 'Lahore', stockKg: 1200 }]
      : path?.endsWith('/workshops') ? [
        { id: 'a', name: 'Ali Workshop', city: 'Kasur', advanceGiven: 50000, advanceUsed: 25000 },
        { id: 'b', name: 'Bilal Workshop', city: 'Lahore', advanceGiven: 1000, advanceUsed: 0 },
      ] : path?.endsWith('/lines') ? [{ id: 'l', title: 'Advance given', day: '2026-12-20', change: 50000 }] : [];
    return { data, loading: false, refetch: vi.fn() };
  },
}));
const user = { uid: 'uid', displayName: 'Rehan' } as User;

describe('owner portal navigation', () => {
  it('opens a business, filters workshops, opens a ledger and switches back', async () => {
    mocked.role = 'Owner';
    render(<MemoryRouter><Portal user={user} /></MemoryRouter>);
    const input = userEvent.setup();
    await input.click(screen.getByRole('button', { name: /Test Yard/ }));
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByText('Rs 7,500')).toBeInTheDocument();
    await input.click(screen.getByRole('button', { name: 'Workshops' }));
    await input.selectOptions(screen.getByRole('combobox', { name: 'City' }), 'Kasur');
    expect(screen.queryByText('Bilal Workshop')).not.toBeInTheDocument();
    await input.type(screen.getByRole('searchbox'), 'Ali');
    await input.click(screen.getByRole('button', { name: /Ali Workshop/ }));
    expect(screen.getByRole('heading', { name: /Ali Workshop · Ledger/ })).toBeInTheDocument();
    expect(screen.getByText('Advance given')).toBeInTheDocument();
    await input.click(screen.getByRole('button', { name: /Back to list/ }));
    expect(screen.getByRole('searchbox')).toHaveValue('Ali');
    expect(screen.getByRole('combobox')).toHaveValue('Kasur');
    await input.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Bilal Workshop')).toBeVisible();
    await input.click(screen.getByRole('button', { name: /Switch business/ }));
    expect(screen.getByRole('heading', { name: 'Choose your business' })).toBeInTheDocument();
  });

  it('checks membership again when returning through browser history', async () => {
    mocked.role = 'Owner';
    const router = createMemoryRouter([{ path: '/', element: <Portal user={user} /> }]);
    render(<RouterProvider router={router} />);
    await userEvent.click(screen.getByRole('button', { name: /Test Yard/ }));
    expect(screen.getByText('Rs 7,500')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: /Switch business/ }));
    mocked.role = 'Assistant';
    mocked.reads.length = 0;
    await act(async () => { await router.navigate(-1); });
    expect(screen.getByText('Access restricted')).toBeVisible();
    expect(screen.queryByText('Rs 7,500')).toBeNull();
    expect(mocked.reads).not.toContain('businesses/yard');
    mocked.role = 'Owner';
    router.dispose();
  });

  it('does not subscribe to business records for a non-owner membership', async () => {
    mocked.role = 'Assistant';
    mocked.reads.length = 0;
    render(<MemoryRouter><Portal user={user} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: /Test Yard/ }));
    expect(screen.getByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
    expect(mocked.reads).not.toContain('businesses/yard');
    expect(mocked.reads).not.toContain('businesses/yard/warehouses');
  });

  it('keeps logout available while waiting for businesses and requires confirmation', async () => {
    mocked.pending = true;
    const input = userEvent.setup();
    const view = render(<MemoryRouter><Portal user={user} /></MemoryRouter>);
    mocked.pending = false;
    expect(screen.getByRole('status', { name: 'Loading records' })).toBeVisible();
    expect(screen.queryByText(/Create your first business/)).toBeNull();
    await input.click(screen.getByRole('button', { name: 'Log out' }));
    await input.click(screen.getByText('Cancel'));
    expect(mocked.logout).not.toHaveBeenCalled();
    view.rerender(<MemoryRouter><Portal user={user} /></MemoryRouter>);
    expect(screen.getByText('Test Yard')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('logs out only when the sheet action is clicked', async () => {
    render(<MemoryRouter><Portal user={user} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    const sheet = screen.getByRole('dialog', { name: 'Log out?' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Log out' }));
    expect(mocked.logout).toHaveBeenCalledOnce();
  });
});
