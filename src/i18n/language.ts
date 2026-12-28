import { createStore, useStore } from '../utils/store';
import { urduLine } from './urdu_line';

export type Translate = (english: string) => string;
export interface Language { urdu: boolean; t: Translate }

const KEY = 'woodyard-language';
const english: Language = { urdu: false, t: (text) => text };
export const languageStore = createStore<Language>(english);

/** The Urdu words are the Android app's own list (urdu.json), plus the ones only the web needs. */
export async function loadUrdu(): Promise<Record<string, string>> {
  const [app, web] = await Promise.all([
    import('./urdu.json'), import('./urdu_web.json'), import('@fontsource/noto-nastaliq-urdu/400.css'),
    import('@fontsource/noto-nastaliq-urdu/600.css'),
  ]);
  return { ...app.default, ...web.default };
}

export async function setLanguage(urdu: boolean) {
  try { localStorage.setItem(KEY, urdu ? 'ur' : 'en'); } catch { /* Kept for this tab only. */ }
  const words = urdu ? await loadUrdu() : null;
  document.documentElement.lang = urdu ? 'ur' : 'en';
  document.documentElement.dir = urdu ? 'rtl' : 'ltr';
  languageStore.set(words ? { urdu: true, t: (text) => words[text] ?? urduLine(text, words) } : english);
}

export async function restoreLanguage() {
  try { if (localStorage.getItem(KEY) === 'ur') await setLanguage(true); } catch { /* Storage is blocked, or the words did not load: English. */ }
}

/** `const { t } = useLanguage()`: a new `t` arrives when the language changes, so every label follows. */
export const useLanguage = () => useStore(languageStore);
