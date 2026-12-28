import { hasUrdu, shown, type Names } from './names';
import type { City, Entry, Person, Warehouse } from './model';

/*
 * Records keep the id of a city and both names of a workshop. These put the names of the chosen language in `name` and
 * `city`, so every page, search and message only ever reads those two.
 */

export const personIn = (p: Person, urdu: boolean): Person => ({ ...p, name: shown(p.names, urdu), city: shown(p.cityNames, urdu) });
export const warehouseIn = (w: Warehouse, urdu: boolean): Warehouse => ({ ...w, city: shown(w.cityNames, urdu) });
/** The same people for a paper or message in another language than the page. */
export const peopleIn = (people: Map<string, Person>, urdu: boolean) => new Map([...people].map(([id, p]) => [id, personIn(p, urdu)]));

export const cityNames = (cities: { id: string; names: Names }[]) => new Map(cities.map((city) => [city.id, city.names]));
export const placePerson = (p: Person, names: Map<string, Names>, urdu: boolean) => personIn({ ...p, cityNames: names.get(p.cityId) ?? p.cityNames }, urdu);
export const placeWarehouse = (w: Warehouse, names: Map<string, Names>, urdu: boolean) => warehouseIn({ ...w, cityNames: names.get(w.cityId) ?? w.cityNames }, urdu);

/** Saved cities with how many use each, A to Z in the chosen language. */
export function cityList(saved: Pick<City, 'id' | 'names' | 'hidden'>[], people: Person[], warehouses: Warehouse[], urdu: boolean): City[] {
  return saved.map((city) => {
    const here = people.filter((p) => p.cityId === city.id);
    const workshops = here.filter((p) => p.type === 'Workshop').length;
    return { ...city, name: shown(city.names, urdu), workshops, people: here.length - workshops, warehouses: warehouses.filter((w) => w.cityId === city.id).length };
  }).sort((a, b) => a.name.localeCompare(b.name, urdu ? 'ur' : 'en'));
}

export interface EntryNames { people: Map<string, Person>; warehouses: Warehouse[]; t: (english: string) => string }
const moneyTitles: Partial<Record<Entry['kind'], string>> = { MoneyIn: 'Payment from {name}', MoneyOut: 'Payment to {name}', Advance: 'Advance to {name}' };

/** Keeps a name in one piece inside a line of the other language, where it would trade places with the words and numbers beside it. */
const apart = (name: string, line: string) => (hasUrdu(name) || hasUrdu(line) ? `\u2068${name}\u2069` : name);
const withName = (pattern: string, name: string) => pattern.replace('{name}', apart(name, pattern));

/** " #4" out of "Alghani #4 +1": which of his trucks it was. */
const truckNumber = (title: string) => / #\d+/.exec(title)?.[0] ?? '';

/** An entry keeps the words of the day it was saved. The names in them follow the person, the warehouse and the language. */
export function entryIn(entry: Entry, { people, warehouses, t }: EntryNames): Entry {
  const cityAt = (id: string | null) => warehouses.find((w) => w.id === id)?.city;
  const pattern = moneyTitles[entry.kind];
  const who = people.get(entry.personIds[0] ?? '');
  if (pattern && who) return { ...entry, title: withName(t(pattern), who.name) };
  // A truck is called by its buyers; one that was saved as "Truck LES-4521" keeps its number in the line under them.
  if (entry.kind === 'Truck' && !entry.title.startsWith('Sold to ')) {
    const buyers = entry.personIds.map((id) => people.get(id)).filter((p) => p && p.type !== 'Partner');
    const number = entry.title.startsWith('Truck') ? entry.title.slice(5).trim() : '';
    if (buyers.length) return { ...entry, title: buyers[0]!.name + truckNumber(entry.title) + (buyers.length > 1 ? ` +${buyers.length - 1}` : ''), detail: number ? `${number} · ${entry.detail}` : entry.detail };
  }
  if (entry.returned && who) return { ...entry, title: withName(t('Returned from {name}'), who.name + truckNumber(entry.title)) };
  const to = cityAt(entry.toWarehouseId);
  if (entry.kind === 'Move' && to) return { ...entry, title: withName(t('Moved to {name}'), to) };
  const into = cityAt(entry.warehouseId);
  // "Lahore · 2 workshops · Imran": the city comes first.
  if (entry.kind === 'StockIn' && into && entry.detail.includes(' · ')) return { ...entry, detail: [apart(into, entry.detail), ...entry.detail.split(' · ').slice(1)].join(' · ') };
  return entry;
}
