import { expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { UserError } from '../data/model';
import useSave from './useSave';

it('shows all mistakes together after the first try, and each goes away once its box is right', async () => {
  const work = vi.fn().mockResolvedValue(undefined);
  const { result, rerender } = renderHook((wrong: { name: string | false; city: string | false }) => useSave(wrong), { initialProps: { name: 'Type a name', city: 'Choose the city' } as { name: string | false; city: string | false } });
  expect(result.current.errorOf('name')).toBeUndefined();
  await act(() => result.current.save(work));
  expect(work).not.toHaveBeenCalled();
  expect(result.current.wrongNow).toBe('Type a name');
  expect([result.current.errorOf('name'), result.current.errorOf('city')]).toEqual(['Type a name', 'Choose the city']);
  rerender({ name: false, city: 'Choose the city' });
  expect(result.current.errorOf('name')).toBeUndefined();
  expect(result.current.wrongNow).toBe('Choose the city');
  rerender({ name: false, city: false });
  await act(() => result.current.save(work));
  expect(work).toHaveBeenCalledOnce();
});

it('puts a mistake the save finds under its box until something changes, and never saves twice at once', async () => {
  const { result } = renderHook(() => useSave());
  let finish = () => {};
  const slow = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  let first: Promise<void>;
  act(() => { first = result.current.save(slow); void result.current.save(slow); });
  expect(result.current.busy).toBe(true);
  await act(async () => { finish(); await first; });
  expect(slow).toHaveBeenCalledOnce();
  act(() => result.current.clear());
  await act(() => result.current.save(async () => { throw new UserError('This phone has an account.', 'phone'); }));
  expect(result.current.errorOf('phone')).toBe('This phone has an account.');
  act(() => result.current.clear());
  expect(result.current.errorOf('phone')).toBeUndefined();
});

it('does not save again on the second click of a double click, even when the first one is done at once', async () => {
  const { result } = renderHook(() => useSave());
  const work = vi.fn().mockResolvedValue(undefined);
  await act(async () => { await result.current.save(work); await result.current.save(work); });
  expect(work).toHaveBeenCalledOnce();
  await act(() => new Promise((resolve) => setTimeout(resolve, 550)));
  await act(() => result.current.save(work));
  expect(work).toHaveBeenCalledTimes(2);
});
