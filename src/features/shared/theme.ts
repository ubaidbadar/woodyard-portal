import { createStore, useStore } from '../../utils/store';

export type Theme = 'Auto' | 'Light' | 'Dark';
const KEY = 'woodyard-theme';
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const store = createStore<Theme>(saved() === 'dark' ? 'Dark' : saved() === 'light' ? 'Light' : 'Auto');

export const useTheme = () => useStore(store);
export function setTheme(theme: Theme) {
  store.set(theme);
  const dark = theme === 'Dark' || (theme === 'Auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  try {
    if (theme === 'Auto') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, theme.toLowerCase());
  } catch { /* Kept for this tab only. */ }
}

/** To the other one of what is on screen now, also when that came from the computer's own setting. */
export const toggleTheme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'Light' : 'Dark');
