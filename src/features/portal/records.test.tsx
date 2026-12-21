import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RecordList from './record_list';
import QueryState from './query_state';
import ThemeSwitch from '../shared/theme_switch';

describe('shared portal controls', () => {
  it('limits the initial list, then displays the remaining batch', async () => {
    const rows = Array.from({ length: 26 }, (_, i) => ({ id: String(i) }));
    render(<RecordList rows={rows} empty="No records">{row => row.id}</RecordList>);
    expect(screen.getAllByRole('listitem')).toHaveLength(25);
    await userEvent.click(screen.getByText('Show 1 more'));
    expect(screen.getAllByRole('listitem')).toHaveLength(26);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offers retry without showing stale data', async () => {
    const refetch = vi.fn();
    render(<QueryState query={{ loading: false, error: 'Offline', refetch, data: 'stale' }}>{value => value}</QueryState>);
    expect(screen.queryByText('stale')).toBeNull();
    await userEvent.click(screen.getByText('Try again'));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('switches both ways and persists the theme', async () => {
    render(<ThemeSwitch />);
    await userEvent.click(screen.getByRole('button', { name: 'Use dark theme' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('woodyard-theme')).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Use light theme' }));
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
