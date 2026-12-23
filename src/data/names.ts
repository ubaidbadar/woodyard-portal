import knownCities from './known_cities.json';

/** A city's or workshop's name as typed. Either one can be blank, never both. */
export interface Names { en: string; ur: string }
export const noNames: Names = { en: '', ur: '' };

const URDU = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
export const hasUrdu = (text: string) => URDU.test(text);

/** The name to show: in the chosen language, or the other one when that is blank. */
export const shown = (names: Names, urdu: boolean) => (urdu ? names.ur || names.en : names.en || names.ur);
/** The name in the other language, for places that show both. */
export const alsoCalled = (names: Names, urdu: boolean) => (names.en && names.ur ? (urdu ? names.en : names.ur) : '');
export const tidy = ({ en, ur }: Names): Names => ({ en: en.trim(), ur: ur.trim() });
/** What was typed, in whichever language there is; '' when nothing was. */
export const anyName = ({ en, ur }: Names) => en.trim() || ur.trim();
/** How a name is saved. Lists are read in the order of `nameLower`, so it is never missing. */
export const nameFields = (names: Names) => ({ name: names.en.trim(), urdu: names.ur.trim(), nameLower: anyName(names).toLowerCase() });
/** One word typed in a search box, put in the right language. */
export const toNames = (typed: string): Names => tidy(hasUrdu(typed) ? { en: '', ur: typed } : { en: typed, ur: '' });

/** For comparing: no capitals, extra spaces or Urdu marks, and one shape for letters that keyboards write in two ways. */
export const fold = (text: string) => text.toLowerCase().normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[أإٱ]/g, 'ا').replace(/[ةۃ]/g, 'ہ').replace(/ه/g, 'ہ').replace(/\s+/g, ' ').trim();

const equal = (a: string, b: string) => fold(a) !== '' && fold(a) === fold(b);
/** The same in either language. */
export const sameNames = (a: Names, b: Names) => equal(a.en, b.en) || equal(a.ur, b.ur);
/** `words` is already folded. */
export const namesMatch = (names: Names, words: string) => fold(names.en).includes(words) || fold(names.ur).includes(words);

/** Cities of Pakistan in both languages, biggest first, so most owners never type one. */
export const cityIdeas: Names[] = knownCities.map(([en, ur]) => ({ en: en!, ur: ur! }));
/** Fills in the blank name of a well-known city. */
export function completeCity(names: Names): Names {
  const known = cityIdeas.find((city) => sameNames(city, names));
  return known ? { en: names.en || known.en, ur: names.ur || known.ur } : names;
}
