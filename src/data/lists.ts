import type { City, Person, Warehouse } from './model';

export const sameCity = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const inCities = (list: Person[], cities: string[]) => (cities.length ? list.filter((p) => cities.some((city) => sameCity(city, p.city))) : list);

const byName = (a: { name: string }, b: { name: string }) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());

/** The saved cities plus every city somebody already uses, A to Z, each with how many use it. */
export function cityList(saved: { id: string; name: string; hidden: boolean }[], people: Person[], warehouses: Warehouse[]): City[] {
  const names = new Map<string, string>();
  for (const name of [...saved, ...people.map((p) => ({ name: p.city })), ...warehouses.map((w) => ({ name: w.city }))].map((c) => c.name.trim())) {
    if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
  }
  return [...names.values()].map((name) => {
    const doc = saved.find((c) => sameCity(c.name, name));
    const here = people.filter((p) => sameCity(p.city, name));
    const workshops = here.filter((p) => p.type === 'Workshop').length;
    return { id: doc?.id ?? null, name: doc?.name ?? name, hidden: doc?.hidden ?? false, workshops, people: here.length - workshops,
      warehouses: warehouses.filter((w) => sameCity(w.city, name)).length };
  }).sort(byName);
}

export const balanceFilters = ['All', 'Advance left', 'You owe', 'Settled'] as const;
export type BalanceFilter = (typeof balanceFilters)[number];
export const workshopSorts = ['Name', 'Most advance left', 'Most owed'] as const;
export type WorkshopSort = (typeof workshopSorts)[number];

export const matchesBalance = (p: Person, filter: BalanceFilter) =>
  filter === 'All' || (filter === 'Advance left' ? p.balance > 0 : filter === 'You owe' ? p.balance < 0 : p.balance === 0);

export function workshopView(list: Person[], filter: BalanceFilter, cities: string[], sort: WorkshopSort) {
  const order = sort === 'Name' ? 0 : sort === 'Most owed' ? 1 : -1;
  return inCities(list.filter((p) => matchesBalance(p, filter)), cities).sort((a, b) => order * (a.balance - b.balance) || byName(a, b));
}

export const peopleBalances = ['Any', 'Advance left', 'They owe me', 'I owe them', 'Settled'] as const;
export type PeopleBalance = (typeof peopleBalances)[number];
/** Workshops and buyers keep "they owe us" as plus, everyone else "we owe them". */
export const theyOwe = (p: Person) => (p.type === 'Buyer' || p.type === 'Workshop' ? p.balance : -p.balance);
export const peopleSorts = ['Name', 'Most to take', 'Most to give'] as const;
export type PeopleSort = (typeof peopleSorts)[number];

export function peopleView(list: Person[], balance: PeopleBalance, cities: string[], sort: PeopleSort) {
  const fits = (p: Person) => balance === 'Any' || (balance === 'Advance left' ? p.advanceGiven > p.advanceUsed : balance === 'They owe me' ? theyOwe(p) > 0 : balance === 'I owe them' ? theyOwe(p) < 0 : p.balance === 0);
  const order = sort === 'Name' ? 0 : sort === 'Most to take' ? -1 : 1;
  return inCities(list.filter(fits), cities).sort((a, b) => order * (theyOwe(a) - theyOwe(b)) || byName(a, b));
}

/** Name, phone, city or area; digits also match a phone typed with spaces. */
export function matchPeople(list: Person[], text: string) {
  const words = text.trim().toLowerCase();
  if (!words) return list;
  const digits = words.replace(/\D/g, '');
  return list.filter((p) => [p.name, p.city, p.area].some((value) => value.toLowerCase().includes(words))
    || (digits.length >= 3 && (p.phone + ' ' + p.phone2).replace(/\D/g, '').includes(digits)));
}
