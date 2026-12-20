import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import useFirestore from './useFirestore';
vi.mock('../auth/session', () => ({ validateSession: vi.fn().mockResolvedValue(undefined) }));

describe('firebase live hook', () => {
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
