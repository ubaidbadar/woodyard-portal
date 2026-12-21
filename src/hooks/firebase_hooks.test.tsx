import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import useFirestore from './useFirestore';
vi.mock('../auth/session', () => ({ validateSession: vi.fn().mockResolvedValue(undefined) }));

describe('firebase live hook', () => {
  it('waits for a fresh snapshot when access returns to the same business', () => {
    const listeners: ((value: string) => void)[] = [];
    const { result, rerender } = renderHook((allowed: boolean) => useFirestore<string>(allowed ? 'yard' : null, next => {
      listeners.push(next);
      return () => {};
    }), { initialProps: true });
    act(() => listeners[0]?.('old balance'));
    rerender(false);
    expect(result.current.data).toBeUndefined();
    rerender(true);
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeUndefined();
    act(() => listeners[1]?.('new balance'));
    expect(result.current.data).toBe('new balance');
  });

  it('unsubscribes and ignores stale results when switching workspace', () => {
    const listeners: ((value: string) => void)[] = [];
    const unsub = vi.fn();
    const { result, rerender, unmount } = renderHook(({ id }) => useFirestore<string>(id, next => {
      listeners.push(next);
      return unsub;
    }), { initialProps: { id: 'first' } });
    expect(result.current.loading).toBe(true);
    act(() => listeners[0]?.('first workspace'));
    expect(result.current.data).toBe('first workspace');
    rerender({ id: 'second' });
    expect(unsub).toHaveBeenCalledOnce();
    expect(result.current.data).toBeUndefined();
    act(() => listeners[0]?.('stale'));
    expect(result.current.data).toBeUndefined();
    act(() => listeners[1]?.('second workspace'));
    expect(result.current.data).toBe('second workspace');
    unmount();
    expect(unsub).toHaveBeenCalledTimes(2);
  });
});
