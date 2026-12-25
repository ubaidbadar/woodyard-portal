import { pickupBill, sum, type Entry } from './model';

/** All that one stock in cost: the sawdust, the labourers and everything else paid for it. The same sums as the phone app's StockInRecord. */
export function stockCost(e: Entry) {
  const sawdust = sum(e.pickups, pickupBill);
  const wages = sum(Object.values(e.wages), (wage) => wage);
  const other = sum(e.costs, (cost) => cost.amount);
  const kg = sum(e.pickups, (p) => p.kg);
  const total = sawdust + wages + other;
  return { kg, sawdust, wages, other, total, perMunn: kg > 0 ? Math.round(total / (kg / 40)) : 0, kgEach: kg / Math.max(1, e.labourerIds.length) };
}

/** What the shared PDF of one stock in holds besides munn, which is always in. */
export interface StockInShare { rates: boolean; labourers: boolean; expenses: boolean }
