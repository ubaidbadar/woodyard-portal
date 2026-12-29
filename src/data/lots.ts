import { blankPerson, blendAverage, HALF, KG_PER_MUNN, pickupBill, sum, type Person, type Pickup, type PersonType, type Truck, type Warehouse } from './model';
import { rateText } from './format';
import { splitBy, stockKg, truckMoney } from './truck_money';

/*
 * Whose sawdust is in a warehouse. Every stock in leaves a lot for each partner who shares it and one for what is only yours, and
 * whatever goes out takes the oldest first, so a sale knows by itself how much of it was shared and what that part cost.
 * Line for line the same rules as the phone app's Lots.kt.
 */

/** What is still there of one stock in. `cost` is what that part cost in all, and only kept for shared sawdust: your own goes at its average. */
export interface Lot { id: string; warehouseId: string; day: string; /** When it was saved: the order within a day. */ order: number; partnerId: string | null; percent: number; kg: number; cost: number }
/** What an entry changes of one lot. */
export interface LotDelta { kg: number; cost: number }
/** One owner's part of what went out: a partner shares its profit, or it is only yours. */
export interface StockPart { partnerId: string | null; percent: number; kg: number; cost: number }
/** What goes out: the `pieces` of lots it takes, oldest first. `parts` is empty while nothing in the warehouse is shared; then it all goes at the average, as always. */
export interface Taken { pieces: Lot[]; parts: StockPart[] }
export const noneTaken: Taken = { pieces: [], parts: [] };

const GRAM = 0.001;
const LONG_AGO = '2000-01-01';
const total = (lots: { kg: number }[]) => sum(lots, (lot) => lot.kg);

/** What `part` kg of a lot cost. The last of it takes what is left, so nothing is lost in rounding. */
const costOf = (lot: { kg: number; cost: number }, part: number) => (part >= lot.kg - GRAM ? lot.cost : Math.round((lot.cost * part) / lot.kg));
const oldestFirst = (a: Lot, b: Lot) => a.day.localeCompare(b.day) || a.order - b.order || (a.id < b.id ? -1 : 1);

/** The lots as the warehouse really has them. Sawdust from before there were lots is the oldest and yours; what a weighing found missing went from the oldest. */
function within(lots: Lot[], w: Warehouse): Lot[] {
  const mine = lots.filter((lot) => lot.warehouseId === w.id && lot.kg > GRAM).sort(oldestFirst);
  const loose = w.stockKg - total(mine);
  if (loose > GRAM) return [{ id: '', warehouseId: w.id, day: LONG_AGO, order: 0, partnerId: null, percent: HALF, kg: loose, cost: 0 }, ...mine];
  let gone = -loose;
  return mine.flatMap((lot) => {
    const less = Math.min(Math.max(gone, 0), lot.kg);
    gone -= less;
    const left = { ...lot, kg: lot.kg - less, cost: lot.cost - costOf(lot, less) };
    return left.kg > GRAM ? [left] : [];
  });
}

/** What `kg` out of warehouse `w` is made of. */
export function take(lots: Lot[], w: Warehouse, kg: number): Taken {
  const there = within(lots, w);
  let need = kg;
  const pieces = there.flatMap((lot) => {
    const part = Math.min(need, lot.kg);
    if (part <= GRAM) return [];
    need -= part;
    return [{ ...lot, kg: part, cost: costOf(lot, part) }];
  });
  const shared = there.filter((lot) => lot.partnerId);
  if (!shared.length) return { pieces, parts: [] };
  // Yours is worth what the warehouse is worth less what the shared sawdust cost.
  const worth = Math.round((w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn) - sum(shared, (lot) => lot.cost);
  const own = { kg: total(there.filter((lot) => !lot.partnerId)), cost: Math.max(0, worth) };
  const parts = new Map<string, Lot[]>();
  for (const piece of pieces) { const key = piece.partnerId ? `${piece.partnerId} ${piece.percent}` : ''; parts.set(key, [...(parts.get(key) ?? []), piece]); }
  return { pieces, parts: [...parts.values()].map((list) => {
    const { partnerId, percent } = list[0]!;
    return { partnerId, percent, kg: total(list), cost: partnerId ? sum(list, (lot) => lot.cost) : costOf(own, total(list)) };
  }) };
}

/** How much of the lots with these ids is still in warehouse `w`. */
export const leftOf = (lots: Lot[], w: Warehouse, ids: string[]) => total(within(lots, w).filter((lot) => ids.includes(lot.id)));

/** Weight, and all that it cost. */
export interface StockSum { kg: number; cost: number }
/** What is only yours and what a partner shares. Together they are all of it. */
export interface Owners { mine: StockSum; shared: StockSum }
/** Whose the sawdust in these warehouses is now, and what it cost: all of their stock and its value. */
export function owners(lots: Lot[], warehouses: Warehouse[]): Owners {
  const each = warehouses.map((w) => {
    const his = within(lots, w).filter((lot) => lot.partnerId);
    const shared = { kg: total(his), cost: sum(his, (lot) => lot.cost) };
    return { shared, mine: { kg: Math.max(0, w.stockKg - shared.kg), cost: Math.max(0, Math.round((w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn) - shared.cost) } };
  });
  const all = (of: keyof Owners) => ({ kg: total(each.map((w) => w[of])), cost: sum(each, (w) => w[of].cost) });
  return { mine: all('mine'), shared: all('shared') };
}

/** What it takes from each lot. */
export const lotDeltas = (taken: Taken): Record<string, LotDelta> => Object.fromEntries(taken.pieces.filter((lot) => lot.id).map((lot) => [lot.id, { kg: -lot.kg, cost: -lot.cost }]));

/** The warehouse as it was before `old` took its sawdust out. All of that was there, also when what came in was cancelled since and the stock is below zero. */
export const withTruck = (w: Warehouse, old: Truck): Warehouse => ({
  ...w, stockKg: Math.max(w.stockKg + stockKg(old), stockKg(old)), avgCostPerMunn: old.parts.length ? blendAverage(w.stockKg, w.avgCostPerMunn, stockKg(old), truckMoney(old).stockSent) : w.avgCostPerMunn,
});

type NewLot = Omit<Lot, 'id' | 'order'>;
/** What a stock in leaves in the warehouse: one lot for each partner and percentage, and one for what is yours. `spent` is the wages and other costs, divided by weight. */
export function lotsOf(pickups: Pickup[], spent: number, warehouseId: string, day: string): NewLot[] {
  const labour = splitBy(spent, pickups.map((p) => p.kg));
  const lots = new Map<string, NewLot>();
  pickups.forEach((p, i) => {
    const partnerId = p.partnerId ?? null;
    const percent = p.partnerShare ?? HALF;
    const key = partnerId ? `${partnerId} ${percent}` : '';
    const lot = lots.get(key) ?? { warehouseId, day, partnerId, percent, kg: 0, cost: 0 };
    lots.set(key, { ...lot, kg: lot.kg + p.kg, cost: partnerId ? lot.cost + pickupBill(p) + labour[i]! : 0 });
  });
  return [...lots.values()];
}

/** What was moved, as lots of the warehouse it came to; `spent` on the way is part of what the shared sawdust cost. They keep their age. */
export function movedTo(taken: Taken, warehouseId: string, spent: number): NewLot[] {
  const joined: NewLot[] = [];
  const more = splitBy(spent, taken.pieces.map((p) => p.kg));
  taken.pieces.forEach(({ id: _id, order: _order, ...p }, i) => {
    const lot = { ...p, warehouseId, cost: p.partnerId ? p.cost + more[i]! : 0 };
    const last = joined.at(-1);
    if (last && last.partnerId === lot.partnerId && (!lot.partnerId || last.percent === lot.percent)) Object.assign(last, { kg: last.kg + lot.kg, cost: last.cost + lot.cost });
    else joined.push(lot);
  });
  return joined;
}

// ---- Selling to another business of your own ----

const OWN = 'biz-';
/** The person who stands for another business of the same owner, in each of the two. */
export const ownBusinessPerson = (businessId: string) => OWN + businessId;
/** The business this person stands for; none for everyone else. */
export const ownBusinessId = (p: Pick<Person, 'id'>) => (p.id.startsWith(OWN) ? p.id.slice(OWN.length) : undefined);
/** A buyer where you sell to it, a seller where you buy from it. */
export const ownBusiness = (id: string, name: string, type: PersonType, cityId: string, rate: number): Person =>
  ({ ...blankPerson, id: ownBusinessPerson(id), name, names: { en: name, ur: '' }, type, cityId, rate: rateText(String(rate || '')) });
