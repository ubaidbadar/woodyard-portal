import { hasPartner, KG_PER_MUNN, pickupBill, rentShare, sum, type Person, type Truck, type TruckDrop } from './model';

/*
 * What a truck earned and who gets it, in whole rupees. Line for line the same rules as the phone app's TruckMoney.kt:
 * both write to one database, so a change here must be made there too.
 *
 * A truck filled straight at the workshops has two sides. Collecting: the sawdust goes to your own business at the inside
 * price, less what it was bought for and the labour. Supply: it is sold to the buyer, less the inside price and the truck's
 * costs. A partner gets half of his side. The inside price only divides the profit; it is never cash and never a sale.
 */
export type TruckFigures = Pick<Truck, 'kg' | 'drops' | 'avgCostPerMunn' | 'loadingLabour' | 'rent' | 'rentBy' | 'otherCosts' | 'pickups' | 'collectCost' | 'insideRate' | 'supplyPartnerId'>;
export type PartnerRole = 'Collect' | 'Supply';
/** What one partner gets of a truck, and what it is half of. */
export interface Share { partnerId: string; role: PartnerRole; kg: number; profit: number; amount: number }

/** What the buyer pays for a drop: the bill, less what was let go. */
export const dropBill = (d: Pick<TruckDrop, 'kg' | 'rate' | 'less'>) => Math.max(0, pickupBill(d) - d.less);
/** Filled at the workshops instead of from a warehouse. */
export const isStraight = (t: Pick<Truck, 'pickups'>) => t.pickups.length > 0;

/** An amount divided by weight, adding up to the rupee. */
export function splitBy(total: number, weights: number[]): number[] {
  let left = total;
  let weight = sum(weights, (w) => w);
  return weights.map((w, i) => {
    const part = i === weights.length - 1 ? left : weight > 0 ? Math.round((left * w) / weight) : 0;
    left -= part;
    weight -= w;
    return part;
  });
}
/** Half of a profit; the odd rupee stays with the owner, and so does a loss. */
const half = (profit: number) => Math.max(0, Math.floor(profit / 2));

export function truckMoney(t: TruckFigures) {
  const sale = sum(t.drops, dropBill);
  const sawdust = isStraight(t) ? sum(t.pickups, pickupBill) : Math.round((t.kg / KG_PER_MUNN) * t.avgCostPerMunn);
  /** What it took to bring it to the buyer; `costs` has the labour of collecting too. */
  const sendCosts = t.loadingLabour + rentShare(t.rent, t.rentBy) + sum(t.otherCosts, (c) => c.amount);
  const costs = sendCosts + t.collectCost;
  const whole = sale - sawdust - costs;

  const partners = isStraight(t) && hasPartner(t);
  const inside = partners ? pickupBill({ kg: t.kg, rate: t.insideRate }) : 0;
  const kgs = t.pickups.map((p) => p.kg);
  const moved = splitBy(inside, kgs);
  const labour = splitBy(t.collectCost, kgs);
  /** One line for each workshop: what it was bought for, its part of the labour, and what it was given at. */
  const collected = t.pickups.map((p, i) => ({ pickup: p, bill: pickupBill(p), labour: labour[i]!, inside: moved[i]!, profit: moved[i]! - pickupBill(p) - labour[i]! }));
  const supply = sale - inside - sendCosts;

  const shares: Share[] = [];
  if (partners) {
    // The workshops shared with one partner count together, a loss on one against the profit of another.
    for (const partnerId of new Set(t.pickups.map((p) => p.partnerId))) {
      if (!partnerId) continue;
      const his = collected.filter((c) => c.pickup.partnerId === partnerId);
      const profit = sum(his, (c) => c.profit);
      shares.push({ partnerId, role: 'Collect', kg: sum(his, (c) => c.pickup.kg), profit, amount: half(profit) });
    }
    if (t.supplyPartnerId) shares.push({ partnerId: t.supplyPartnerId, role: 'Supply', kg: t.kg, profit: supply, amount: half(supply) });
  }
  const shared = sum(shares, (s) => s.amount);
  return { sale, sawdust, costs, sendCosts, whole, partners, inside, collected, collectProfit: sum(collected, (c) => c.profit), supply, shares, shared, /** Yours, after the partners. */ profit: whole - shared };
}

/** What a partner may have of his share now: as much of it as the buyer has paid of the sale. */
export const readyPart = (share: number, paid: number, sale: number) => (paid >= sale ? share : Math.floor((share * paid) / sale));

/**
 * How much of each truck is paid. A buyer's money pays the oldest truck first, so what he still owes stands on the newest
 * ones. `trucks` come newest saved first; `owes` is a buyer's balance today.
 */
export function paidOf(trucks: Truck[], owes: (buyerId: string) => number): Map<string, number> {
  const left = new Map<string, number>();
  const paid = new Map<string, number>();
  for (const t of newestFirst(trucks)) {
    for (const d of t.drops) {
      const bill = dropBill(d);
      const owed = left.get(d.buyerId) ?? Math.max(0, owes(d.buyerId));
      const open = Math.min(bill, owed);
      left.set(d.buyerId, owed - open);
      paid.set(t.id, (paid.get(t.id) ?? 0) + bill - open);
    }
  }
  return paid;
}
const newestFirst = (trucks: Truck[]) => trucks.filter((t) => !t.cancelled).sort((a, b) => b.day.localeCompare(a.day));

export interface PartnerTruck { truck: Truck; share: Share; /** Of his share, what the buyer's money has made ready; the rest waits. */ ready: number; /** Of what is ready, what he has not been paid. */ due: number }
/** A partner's trucks, newest first. What was paid to him pays the oldest one first too. */
export function partnerTrucks(p: Person, trucks: Truck[], paid: Map<string, number>): PartnerTruck[] {
  const rows = newestFirst(trucks).flatMap((truck) => {
    const { shares, sale } = truckMoney(truck);
    return shares.filter((share) => share.partnerId === p.id).map((share) => ({ truck, share, ready: readyPart(share.amount, paid.get(truck.id) ?? 0, sale) }));
  });
  let left = Math.max(0, p.balance - waitingOf(rows));
  return rows.map((row) => { const due = Math.min(row.ready, left); left -= due; return { ...row, due }; });
}
const waitingOf = (rows: { share: Share; ready: number }[]) => sum(rows, (row) => row.share.amount - row.ready);

/** What waits for the buyers' money, for each partner. */
export function waitingFor(partners: Person[], trucks: Truck[], paid: Map<string, number>): Map<string, number> {
  return new Map(partners.map((p) => [p.id, waitingOf(partnerTrucks(p, trucks, paid))]));
}
