import { describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { createStore, useStore } from './store';

describe('createStore', () => {
  it('sets a value or applies an updater, and notifies subscribers', () => {
    const store = createStore(1);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.set(2);
    store.set((prev) => prev + 1);
    expect(store.get()).toBe(3);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    store.set(10);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('re-renders components that read it through useStore', () => {
    const store = createStore('a');
    const { result } = renderHook(() => useStore(store));
    expect(result.current).toBe('a');

    act(() => store.set('b'));
    expect(result.current).toBe('b');
  });
});
