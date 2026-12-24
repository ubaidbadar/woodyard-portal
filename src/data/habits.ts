// What Stock in starts with, taken from the last stock ins: the same labourers as last time and the workshops
// used most, so most days only the weights are typed. The same rules as the phone app's StockInHabits.kt.
import { shiftDay } from './format';
import { isDirect, type Entry } from './model';

/** How many workshops wait on the page; the others are behind "+". */
export const STOCK_IN_ROWS = 3;

/** The stock ins of the last month, newest first. `entries` come newest saved first. */
export const recentStockIns = (entries: Entry[], today: string) =>
  entries.filter((e) => e.kind === 'StockIn' && e.status !== 'Cancelled' && e.day >= shiftDay(today, -30) && e.day <= today)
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
export function startWorkshops(runs: Entry[], workshops: { id: string }[], first?: string) {
  const uses = runs.flatMap((run) => run.pickups.filter((p) => !isDirect(p)).map((p) => p.workshopId));
  const used = mostUsedFirst(workshops, uses).map((p) => p.id).filter((id) => uses.includes(id));
  const start = first && workshops.some((p) => p.id === first) ? [first, ...used] : used;
  return [...new Set(start)].slice(0, STOCK_IN_ROWS);
}
