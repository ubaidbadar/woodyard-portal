import { fold, namesMatch } from './names';
import type { Entry, Person } from './model';

/** Nobody limited to cities: everyone. */
export const inCities = (list: Person[], cityIds: string[]) => (cityIds.length ? list.filter((p) => cityIds.includes(p.cityId)) : list);

/** The cities some people are in, A to Z, with how many each has. */
export function citiesOf(list: Person[]) {
  const found = new Map<string, { id: string; name: string; count: number }>();
  for (const p of list) if (p.cityId) found.set(p.cityId, { id: p.cityId, name: p.city, count: (found.get(p.cityId)?.count ?? 0) + 1 });
  return [...found.values()].sort(byName);
}

const byName = (a: { name: string }, b: { name: string }) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

export const balanceFilters = ['All', 'Advance left', 'You owe', 'Settled'] as const;
export type BalanceFilter = (typeof balanceFilters)[number];
export const workshopSorts = ['Name', 'Most advance left', 'You owe most'] as const;
export type WorkshopSort = (typeof workshopSorts)[number];

export const matchesBalance = (p: Person, filter: BalanceFilter) =>
  filter === 'All' || (filter === 'Advance left' ? p.balance > 0 : filter === 'You owe' ? p.balance < 0 : p.balance === 0);

export function workshopView(list: Person[], filter: BalanceFilter, cities: string[], sort: WorkshopSort) {
  const order = sort === 'Name' ? 0 : sort === 'You owe most' ? 1 : -1;
  return inCities(list.filter((p) => matchesBalance(p, filter)), cities).sort((a, b) => order * (a.balance - b.balance) || byName(a, b));
}

export const peopleBalances = ['Any', 'Advance left', 'They owe me', 'I owe them', 'Settled'] as const;
export type PeopleBalance = (typeof peopleBalances)[number];
/** Workshops and buyers keep "they owe us" as plus, everyone else "we owe them". */
export const theyOwe = (p: Person) => (p.type === 'Buyer' || p.type === 'Workshop' ? p.balance : p.waiting - p.balance);
export const peopleSorts = ['Name', 'Most to take', 'Most to give'] as const;
export type PeopleSort = (typeof peopleSorts)[number];

export function peopleView(list: Person[], balance: PeopleBalance, cities: string[], sort: PeopleSort) {
  const fits = (p: Person) => balance === 'Any' || (balance === 'Advance left' ? p.advanceGiven > p.advanceUsed : balance === 'They owe me' ? theyOwe(p) > 0 : balance === 'I owe them' ? theyOwe(p) < 0 : p.balance === 0);
  const order = sort === 'Name' ? 0 : sort === 'Most to take' ? -1 : 1;
  return inCities(list.filter(fits), cities).sort((a, b) => order * (theyOwe(a) - theyOwe(b)) || byName(a, b));
}

/** Name or city in either language, phone or area; digits also match a phone typed with spaces. */
export function matchPeople(list: Person[], text: string) {
  const words = fold(text);
  if (!words) return list;
  const digits = words.replace(/\D/g, '');
  return list.filter((p) => namesMatch(p.names, words) || namesMatch(p.cityNames, words) || fold(p.area).includes(words)
    || (digits.length >= 3 && (p.phone + ' ' + p.phone2).replace(/\D/g, '').includes(digits)));
}

/** Entries with these words in them, of a person called that, or of that amount ("75,000", "75000" and "Rs 75000" are the same). The same rule as the phone app's FindEntries.kt. */
export function matchEntries(entries: Entry[], text: string, people: Person[]): Entry[] {
  const words = text.trim().toLowerCase();
  if (!words) return [];
  const amount = words.replace(/[,\s]|rs/g, '');
  // One or two letters are in nearly every name.
  const who = new Set(words.length > 2 ? people.filter((p) => namesMatch(p.names, fold(words))).map((p) => p.id) : []);
  return entries.filter((e) => e.personIds.some((id) => who.has(id)) || [e.title, e.detail, ...e.pickups.map((x) => x.seller)].join(' ').toLowerCase().includes(words)
    || (/^\d{2,}$/.test(amount) && String(Math.abs(e.amount)).includes(amount)));
}
