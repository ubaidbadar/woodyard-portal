import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let seen: ResizeObserverCallback;
const id = { initialize: vi.fn(), prompt: vi.fn(), cancel: vi.fn(), renderButton: vi.fn() };
beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver', class { constructor(callback: ResizeObserverCallback) { seen = callback; } observe() {} disconnect() {} });
});
afterEach(() => { vi.unstubAllGlobals(); document.head.innerHTML = ''; });

async function show() {
  const { showGoogle } = await import('./google');
  const place = document.createElement('div');
  const [onToken, onReady] = [vi.fn(), vi.fn()];
  const stop = showGoogle(place, onToken, onReady);
  Object.assign(window, { google: { accounts: { id } } });
  document.querySelector<HTMLScriptElement>('script[src*="gsi"]')!.onload!(new Event('load'));
  await new Promise((resolve) => setTimeout(resolve));
  return { place, onToken, onReady, stop };
}

it('asks for the account dialog of the browser, and never logs in without a choice', async () => {
  const { onToken, stop } = await show();
  const options = id.initialize.mock.calls[0]![0] as { callback: (answer: { credential: string }) => void };
  expect(options).toMatchObject({ use_fedcm_for_button: true, use_fedcm_for_prompt: true, auto_select: false, button_auto_select: false });
  options.callback({ credential: 'token' });
  expect(onToken).toHaveBeenCalledWith('token');
  stop();
  options.callback({ credential: 'late' });
  expect(onToken).toHaveBeenCalledOnce();
  expect(id.cancel).toHaveBeenCalledOnce();
});

it('takes the clicks only when Google has really drawn its button', async () => {
  const { place, onReady } = await show();
  const frame = document.createElement('iframe');
  place.append(frame);
  seen([], {} as ResizeObserver);
  expect(onReady).not.toHaveBeenCalled();
  Object.defineProperty(frame, 'offsetHeight', { value: 44 });
  seen([], {} as ResizeObserver);
  expect(onReady).toHaveBeenCalledOnce();
});
