import type { Truck } from './model';

/*
 * Which truck to a buyer it is: Alghani #1, #2, #3. It counts on for ever and a number is never used again, also when a truck was
 * cancelled. It is saved on the truck, and the buyer keeps the last one, so nothing is counted to give the next.
 * Line for line the same rules as the phone app's TruckNumbers.kt.
 */

export const firstBuyer = (t: Pick<Truck, 'drops' | 'soldTo'>) => (t.soldTo ? undefined : t.drops[0]?.buyerId);

/**
 * The numbers that are still missing. Trucks from before they were counted get theirs from the oldest on. When two phones sent one to
 * the same buyer without internet both have the same number, and the later one gets the next. `trucks` come newest saved first.
 */
export function missingNumbers(trucks: Truck[]): Map<string, number> {
  const found = new Map<string, number>();
  const buyers = new Map<string, Truck[]>();
  for (const t of [...trucks].reverse()) { const id = firstBuyer(t); if (id) buyers.set(id, [...(buyers.get(id) ?? []), t]); }
  for (const his of buyers.values()) {
    const used = new Set<number>();
    const without = his.filter((t) => { const fresh = t.serial > 0 && !used.has(t.serial); if (fresh) used.add(t.serial); return !fresh; });
    let last = Math.max(0, ...used);
    for (const t of without.sort((a, b) => a.day.localeCompare(b.day))) found.set(t.id, ++last);
  }
  return found;
}

/** Every truck with its number. */
export function numbered(trucks: Truck[]): Truck[] {
  const missing = missingNumbers(trucks);
  return missing.size ? trucks.map((t) => (missing.has(t.id) ? { ...t, serial: missing.get(t.id)! } : t)) : trucks;
}

/** The number of the next truck to this buyer. `last` is what he keeps himself. */
export const nextNumber = (trucks: Truck[], buyerId: string, last: number) => Math.max(last, ...numbered(trucks).filter((t) => firstBuyer(t) === buyerId).map((t) => t.serial)) + 1;

/** The same truck, read by itself, with the number it has among `trucks`. */
export const withNumber = (t: Truck, trucks: Truck[]): Truck => { const same = trucks.find((other) => other.id === t.id); return same ? { ...t, serial: same.serial } : t; };
