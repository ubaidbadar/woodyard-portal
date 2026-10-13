import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import useGet from './useGet';
import usePost from './usePost';
import api from '../config/api';
import { toast } from '../ui/toast';

vi.mock('../config/api', () => ({ default: vi.fn() }));
vi.mock('../ui/toast', () => ({ toast: { error: vi.fn() } }));

const request = vi.mocked(api as unknown as (config: { url?: string; signal?: AbortSignal }) => Promise<unknown>);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  request.mockReset();
  vi.mocked(toast.error).mockReset();
});

describe('useGet', () => {
  it('loads data and derives loading', async () => {
    request.mockResolvedValue({ data: ['a'] });
    const { result } = renderHook(() => useGet<string[]>('/posts'));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(['a']);
    expect(result.current.error).toBeUndefined();
  });

  it('reports a failure once, as state and as a toast', async () => {
    request.mockRejectedValue(new Error('Server down'));
    const { result } = renderHook(() => useGet('/posts'));

    await waitFor(() => expect(result.current.error).toBe('Server down'));
    expect(result.current.loading).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(1);
  });

  it('aborts the previous request and ignores its late response when the url changes', async () => {
    const first = deferred<{ data: string }>();
    const second = deferred<{ data: string }>();
    request.mockImplementation(({ url }) => (url === '/a' ? first.promise : second.promise));

    const { result, rerender } = renderHook(({ url }) => useGet<string>(url), { initialProps: { url: '/a' } });
    const firstSignal = request.mock.calls[0]?.[0].signal;
    rerender({ url: '/b' });
    expect(firstSignal?.aborted).toBe(true);

    await act(async () => second.resolve({ data: 'B' }));
    await act(async () => first.resolve({ data: 'A (stale)' }));

    expect(result.current.data).toBe('B');
    expect(result.current.loading).toBe(false);
  });

  it('refetches when params change', async () => {
    request.mockResolvedValue({ data: [] });
    const { rerender } = renderHook(({ page }) => useGet('/posts', { params: { page } }), {
      initialProps: { page: 1 },
    });
    await waitFor(() => expect(request).toHaveBeenCalledTimes(1));

    rerender({ page: 1 });
    rerender({ page: 2 });
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(request.mock.lastCall?.[0]).toMatchObject({ params: { page: 2 } });
  });

  it('skip defers the request until refetch, and updateData edits the cache', async () => {
    request.mockResolvedValue({ data: 1 });
    const { result } = renderHook(() => useGet<number>('/count', { skip: true }));
    expect(result.current.loading).toBe(false);
    expect(request).not.toHaveBeenCalled();

    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.data).toBe(1));

    act(() => result.current.updateData((current) => (current ?? 0) + 1));
    expect(result.current.data).toBe(2);
  });

  it('does not report a request cancelled by unmounting', async () => {
    const pending = deferred<never>();
    request.mockReturnValue(pending.promise);
    const { unmount } = renderHook(() => useGet('/posts'));

    unmount();
    await act(async () => pending.reject(new Error('canceled')));
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe('usePost', () => {
  it('submits, exposes the response and calls onSuccess', async () => {
    request.mockResolvedValue({ data: { id: 1 } });
    const onSuccess = vi.fn();
    const { result } = renderHook(() => usePost<{ id: number }>('/posts'));

    await act(() => result.current.submit({ data: { title: 'Hi' }, onSuccess }));

    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', url: '/posts', data: { title: 'Hi' } }));
    expect(onSuccess).toHaveBeenCalledWith({ id: 1 });
    expect(result.current).toMatchObject({ loading: false, data: { id: 1 }, body: { title: 'Hi' } });
  });

  it('ignores a second submit while one is in flight', async () => {
    const pending = deferred<{ data: string }>();
    request.mockReturnValue(pending.promise);
    const { result } = renderHook(() => usePost<string>('/posts'));

    let first!: Promise<void>;
    act(() => {
      first = result.current.submit();
      void result.current.submit();
    });
    expect(result.current.loading).toBe(true);

    await act(async () => {
      pending.resolve({ data: 'ok' });
      await first;
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('reports errors through state, onError and a toast unless silent', async () => {
    request.mockRejectedValue(new Error('Nope'));
    const onError = vi.fn();
    const { result } = renderHook(() => usePost('/posts'));

    await act(() => result.current.submit({ onError }));
    expect(result.current.error).toBe('Nope');
    expect(onError).toHaveBeenCalledWith('Nope');
    expect(toast.error).toHaveBeenCalledTimes(1);

    await act(() => result.current.submit({ silent: true }));
    expect(toast.error).toHaveBeenCalledTimes(1);

    act(() => result.current.reset());
    expect(result.current.error).toBeUndefined();
    expect(result.current.loading).toBe(false);
  });

  it('returns to idle after resetDelay', async () => {
    vi.useFakeTimers();
    try {
      request.mockResolvedValue({ data: 'ok' });
      const { result } = renderHook(() => usePost<string>('/posts'));

      await act(() => result.current.submit({ resetDelay: 1000 }));
      expect(result.current.data).toBe('ok');

      act(() => vi.advanceTimersByTime(1000));
      expect(result.current.data).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
