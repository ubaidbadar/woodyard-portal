import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { User } from 'firebase/auth';
import Portal from './portal';

const mocked = vi.hoisted(() => ({ role: 'Owner', reads: [] as string[] }));
vi.mock('../../auth', () => ({ logout: vi.fn() }));
vi.mock('../../hooks/useFirebaseDocument', () => ({
  default: (path: string | null) => {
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
    render(<Portal user={user} />);
    const input = userEvent.setup();
    await input.click(screen.getByRole('button', { name: /Test Yard/ }));
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByText('Rs 7,500')).toBeInTheDocument();
    await input.click(screen.getByRole('button', { name: 'Workshops' }));
    await input.selectOptions(screen.getByRole('combobox', { name: 'City' }), 'Kasur');
    expect(screen.queryByText('Bilal Workshop')).not.toBeInTheDocument();
    await input.click(screen.getByRole('button', { name: /Ali Workshop/ }));
    expect(screen.getByRole('heading', { name: /Ali Workshop · Ledger/ })).toBeInTheDocument();
    expect(screen.getByText('Advance given')).toBeInTheDocument();
    await input.click(screen.getByRole('button', { name: 'Switch business' }));
    expect(screen.getByRole('heading', { name: 'Choose your business' })).toBeInTheDocument();
  });

  it('does not subscribe to business records for a non-owner membership', async () => {
    mocked.role = 'Assistant';
    mocked.reads.length = 0;
    render(<Portal user={user} />);
    await userEvent.click(screen.getByRole('button', { name: /Test Yard/ }));
    expect(screen.getByRole('heading', { name: 'Access restricted' })).toBeInTheDocument();
    expect(mocked.reads).not.toContain('businesses/yard');
    expect(mocked.reads).not.toContain('businesses/yard/warehouses');
  });
});
