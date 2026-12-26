import './drawn';
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup, configure } from '@testing-library/react';

// jsdom does not implement ResizeObserver (used by ExpandableText).
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub;

// Tests look at the app as on a phone: one page at a time. A test of the wide window sets its own width.
window.innerWidth = 390;

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// Pages load when they are first opened, which takes longer on a busy machine.
configure({ asyncUtilTimeout: 5000 });
