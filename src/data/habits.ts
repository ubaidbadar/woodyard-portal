// What Stock in and Send truck start with, taken from the last ones: the same labourers as last time and the workshops
// or buyers used most, so most days only the weights are typed. The same rules as the phone app's StockInHabits.kt.
import { shiftDay } from './format';
import { isDirect, type Entry, type Truck } from './model';

/** How many workshops or buyers wait on the page; the others are behind "+". */
const START_ROWS = 3;

/** The stock ins of the last month, newest first, without what went straight on a truck. `entries` come newest saved first. */
export const recentStockIns = (entries: Entry[], today: string) =>
  entries.filter((e) => e.kind === 'StockIn' && !e.refId && e.status !== 'Cancelled' && e.day >= shiftDay(today, -30) && e.day <= today)
    .sort((a, b) => b.day.localeCompare(a.day));

/** `people` with the ones used most first; the rest keep their order. */
export function mostUsedFirst<T extends { id: string }>(people: T[], uses: string[]): T[] {
  const count = new Map<string, number>();
  for (const id of uses) count.set(id, (count.get(id) ?? 0) + 1);
  return [...people].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0));
}

/** The labourers of the newest stock in, without anyone who is not there any more. */
export function lastLabourers(runs: Entry[], labourers: { id: string }[]) {
  const known = new Set(labourers.map((p) => p.id));
  return (runs[0]?.labourerIds ?? []).filter((id) => known.has(id));
}

/** The workshops that start on the page: `first` (Stock in was opened from it), then the ones used most. */
export const startWorkshops = (runs: Entry[], workshops: { id: string }[], first?: string) =>
  startRows(workshops, runs.flatMap((run) => run.pickups.filter((p) => !isDirect(p)).map((p) => p.workshopId)), first);

/** The buyers that start on Send truck: `first` (it was opened from their page), then the ones sold to most. */
export const startBuyers = (trucks: Truck[], buyers: { id: string }[], first?: string) =>
  startRows(buyers, trucks.flatMap((truck) => truck.drops.map((d) => d.buyerId)), first);

/** The workshops that start on a truck filled at them: the ones on the last such trucks most. */
export const startPickups = (trucks: Truck[], workshops: { id: string }[]) =>
  startRows(workshops, trucks.flatMap((truck) => truck.pickups.map((p) => p.workshopId)));

function startRows(people: { id: string }[], uses: string[], first?: string) {
  const used = mostUsedFirst(people, uses).map((p) => p.id);
  return [...new Set([...(first && used.includes(first) ? [first] : []), ...used])].slice(0, START_ROWS);
}
