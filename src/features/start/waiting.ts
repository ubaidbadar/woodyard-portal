import { useLayoutEffect } from 'react';
import { createStore, useStore } from '../../utils/store';

/** The longest a page may keep the logo up for its own lists; after that it shows its grey shapes. */
const PATIENCE = 2500;
const waiting = createStore(0);
let started = false;

/** Keeps the logo on screen while this component is mounted. */
export function useKeepLogo(on = true, patience?: number) {
  useLayoutEffect(() => {
    if (!on) return;
    let held = true;
    waiting.set((n) => n + 1);
    const release = () => { if (held) { held = false; waiting.set((n) => n - 1); } };
    const timer = patience ? window.setTimeout(release, patience) : 0;
    return () => { window.clearTimeout(timer); release(); };
  }, [on, patience]);
}

/** Opening or reloading a page goes from the logo straight to the finished page: its first lists hold the logo a little too. */
export function useKeepLogoAtStart() {
  useKeepLogo(!started, PATIENCE);
}

export const useWaiting = () => useStore(waiting) > 0;
export const markStarted = () => { started = true; };
export const hasStarted = () => started;
