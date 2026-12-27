import type { Owners, StockSum } from './lots';
import { KG_PER_MUNN, pickupBill, ratePerMunn, sum, wageFor, type Entry, type Person } from './model';
import { splitBy } from './truck_money';

/** What each munn cost, in whole rupees. */
export const costPerMunn = (cost: number, kg: number) => (kg > 0 ? Math.round(cost / (kg / KG_PER_MUNN)) : 0);

/** All that one stock in cost: the sawdust, the labourers and everything else paid for it. The same sums as the phone app's StockInRecord. */
export function stockCost(e: Entry) {
  const sawdust = sum(e.pickups, pickupBill);
  const wages = sum(Object.values(e.wages), (wage) => wage);
  const other = sum(e.costs, (cost) => cost.amount);
  const kg = sum(e.pickups, (p) => p.kg);
  const total = sawdust + wages + other;
  return { kg, sawdust, wages, other, total, perMunn: costPerMunn(total, kg), kgEach: kg / Math.max(1, e.labourerIds.length) };
}

/** What a labourer earns for `kg`. On a stock in that is changed (`old`) he keeps the rate it was saved with, whatever his rate is today. */
export function wageIn(old: Entry | undefined, id: string, p: Person | undefined, kg: number, kgPerMunn: number) {
  const now = wageFor(p, kg, kgPerMunn);
  const was = old?.wages[id];
  if (!old || was === undefined) return now;
  const { kgEach } = stockCost(old);
  if (wageFor(p, kgEach, kgPerMunn) === was) return now;
  return ratePerMunn(p) === null || kgEach <= 0 ? was : Math.round((was * kg) / kgEach);
}

/** Whose sawdust: all of it, only yours, or what a partner shares. */
export type Whose = 'All' | 'Mine' | 'Shared';
/** Whose a stock in is; `All` when some of it is yours and some is shared. */
export const whoseIs = (e: Entry): Whose => (!e.pickups.some((p) => p.partnerId) ? 'Mine' : e.pickups.every((p) => p.partnerId) ? 'Shared' : 'All');
/** The purchases of that part of it. */
export const pickupsOf = (e: Entry, whose: Whose) => (whose === 'All' ? e.pickups : e.pickups.filter((p) => Boolean(p.partnerId) === (whose === 'Shared')));

/** Weight and cost of that part of a stock in, with its part of the wages and other costs: the same rule as its lots. The two parts are the whole, to the rupee. */
export function partOf(e: Entry, whose: Whose): StockSum {
  const { kg, wages, other, total } = stockCost(e);
  if (whose === 'All') return { kg, cost: total };
  const spent = splitBy(wages + other, e.pickups.map((p) => p.kg));
  const shared = sum(e.pickups, (p) => (p.partnerId ? pickupBill(p) + spent[e.pickups.indexOf(p)]! : 0));
  return { kg: sum(pickupsOf(e, whose), (p) => p.kg), cost: whose === 'Shared' ? shared : total - shared };
}
/** What is only yours of these, and what is in partnership. */
export function mineAndShared(entries: Entry[]): Owners {
  const all = (whose: Whose) => { const parts = entries.map((e) => partOf(e, whose)); return { kg: sum(parts, (p) => p.kg), cost: sum(parts, (p) => p.cost) }; };
  return { mine: all('Mine'), shared: all('Shared') };
}

/** What the shared PDF of one stock in holds besides munn, which is always in. */
export interface StockInShare { rates: boolean; labourers: boolean; expenses: boolean }
