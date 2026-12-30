import { HALF, truckTitle, hasPartner, KG_PER_MUNN, pickupBill, rentShare, restOf, sum, type Entry, type Person, type Pickup, type Truck, type TruckDrop } from './model';

/*
 * What a truck earned and who gets it, in whole rupees. Line for line the same rules as the phone app's TruckMoney.kt:
 * both write to one database, so a change here must be made there too.
 *
 * A truck filled straight at the workshops has two sides. Collecting: the sawdust goes to your own business at the inside
 * price, less what it was bought for and the labour. Supply: it is sold to the buyer, less the inside price and the truck's
 * costs. A partner gets his percentage of his side. The inside price only divides the profit; it is never cash and never a sale.
 *
 * A truck can have both on it. Its sale, less the truck's costs, is then divided by weight between what came out of the warehouse and
 * what was bought for it, and each part follows its own rule.
 *
 * What came back is your stock again, at what it had cost and with the same partners. The truck then has only what the buyer kept,
 * with all of its costs and the rent of the way back.
 *
 * What leaves a warehouse knows how much of it was shared (lots.ts): that part gets the sale by weight, less the truck's costs, and the
 * partner has his percentage of what is left after its cost. Stock ins from before that kept his share themselves, at an inside price.
 */
export type TruckFigures = Pick<Truck, 'kg' | 'drops' | 'avgCostPerMunn' | 'loadingLabour' | 'rent' | 'rentBy' | 'otherCosts' | 'pickups' | 'collectCost' | 'insideRate' | 'supplyPartnerId' | 'supplyShare' | 'parts' | 'warehouseId'> & Partial<Pick<Truck, 'returned'>>;
export type PartnerRole = 'Collect' | 'Supply';
/** What one partner gets: `percent` of the `profit` on his side. */
export interface Share {
  partnerId: string; role: PartnerRole; percent: number; kg: number; profit: number; amount: number;
  /** When he collects: what was bought at the workshops he shares, their part of the labour, and what it was given at. */
  pickups: Pickup[]; labour: number; inside: number; insideRate: number;
  /** What of the bills of `pickups` came back as stock. */
  back: number;
}

type Billed = Pick<TruckDrop, 'kg' | 'rate' | 'less'> & Partial<Pick<TruckDrop, 'receivedKg' | 'byFactory' | 'backKg'>>;
/** The weight the buyer pays for: what the factory weighed or what was sent, less what came back. */
export const billKg = (d: Billed) => restOf(d.byFactory && d.receivedKg !== null && d.receivedKg !== undefined ? d.receivedKg : d.kg, d.backKg ?? 0);
/** The bill before anything is let go. */
export const fullBill = (d: Billed) => pickupBill({ kg: billKg(d), rate: d.rate });
/** What the buyer pays for a drop: the bill, less what was let go. */
export const dropBill = (d: Billed) => Math.max(0, fullBill(d) - d.less);
/** What the buyer gave when it was sent: all of it, or what was typed, and never more than the bill of that day. The factory may weigh less later: what he gave stays. */
export const dropPaid = (t: Pick<Truck, 'paidNow'>, d: TruckDrop) => (t.paidNow ? dropBill(d) : Math.min(Math.max(0, d.paid), Math.max(dropBill(d), pickupBill(d) - d.less)));
/** The bills of a truck together, what was let go of them, and what the buyers weighed as far as they did. */
export const truckBill = (t: Pick<Truck, 'drops'>) => sum(t.drops, fullBill);
export const truckLetGo = (t: Pick<Truck, 'drops'>) => sum(t.drops, (d) => fullBill(d) - dropBill(d));
export const factoryKg = (t: Pick<Truck, 'kg' | 'drops'>) => t.kg + sum(t.drops, (d) => (d.receivedKg ?? d.kg) - d.kg);
export const isWeighed = (t: Pick<Truck, 'drops'>) => t.drops.some((d) => d.receivedKg !== null);
type CameBack = Pick<Truck, 'kg' | 'drops'> & Partial<Pick<Truck, 'returned'>>;
export const backKg = (t: Pick<Truck, 'drops'>) => sum(t.drops, (d) => d.backKg ?? 0);
/** All of it came back: there is nothing left to bill. */
export const allBack = (t: CameBack) => Boolean(t.returned) && t.drops.every((d) => billKg(d) < 0.005);
/** The order is off: the buyer cancelled it, or the entry was wrong. */
export const isOff = (t: Pick<Truck, 'cancelled' | 'returned'>) => t.cancelled || Boolean(t.returned?.byBuyer);
/** How much of the load came back, from 0 to 1. */
export const backPart = (t: CameBack) => (!t.returned || t.kg <= 0 ? 0 : allBack(t) && t.drops.every((d) => d.receivedKg === null) ? 1 : Math.min(1, Math.max(0, backKg(t) / t.kg)));
/** A sale to another business of yours has nothing to complete: it is finished once it is paid. Neither has a truck that came back with all of it. */
export const isFinished = (t: Truck, paid: number) => t.completed !== null || allBack(t) || (t.soldTo !== null && paid >= sum(t.drops, dropBill));
/** Who it went to and which of his trucks it is: "Alghani #4", or "Alghani #4 +1" for more buyers; the number when no buyer is known. */
export function truckTo(t: Pick<Truck, 'soldTo' | 'number' | 'drops' | 'serial'>, people: Map<string, Person>): string {
  if (t.soldTo) return t.number;
  const [first, ...more] = [...new Set(t.drops.map((d) => d.buyerId))].map((id) => people.get(id)?.name).filter(Boolean);
  return first ? first + (t.serial > 0 ? ` #${t.serial}` : '') + (more.length ? ` +${more.length}` : '') : truckTitle(t);
}
/** Nothing of it came out of a warehouse. */
export const isStraight = (t: Pick<Truck, 'warehouseId'>) => t.warehouseId === '';
/** What was bought for it at the workshops, and what came out of the warehouse. */
export const pickedKg = (t: Pick<Truck, 'pickups'>) => sum(t.pickups, (p) => p.kg);
export const stockKg = (t: Pick<Truck, 'warehouseId' | 'pickups' | 'kg'>) => (isStraight(t) ? 0 : restOf(t.kg, pickedKg(t)));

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
/** His percentage of a profit; the odd rupee stays with the owner, and so does a loss. */
const partOf = (profit: number, percent: number) => Math.max(0, Math.floor((profit * percent) / 100));

/** The workshops shared with one partner count together, a loss on one against the profit of another. */
function collectShare(partnerId: string, pickups: Pickup[], labour: number, inside: number, insideRate: number, kept = 1, back = 0): Share {
  const profit = inside - sum(pickups, pickupBill) + back - labour;
  const percent = pickups[0]?.partnerShare ?? HALF;
  return { partnerId, role: 'Collect', percent, kg: sum(pickups, (p) => p.kg) * kept, profit, amount: partOf(profit, percent), pickups, labour, inside, insideRate, back };
}
const partnersOf = (pickups: Pickup[]) => [...new Set(pickups.map((p) => p.partnerId))].filter((id): id is string => Boolean(id));

/** Who shares in a stock in that was saved with an inside price. `spent` is the wages and everything else paid to bring it, divided by weight over all of it. */
export function stockShares(pickups: Pickup[], spent: number, insideRate: number): Share[] {
  if (insideRate <= 0) return [];
  const labour = splitBy(spent, pickups.map((p) => p.kg));
  return partnersOf(pickups).map((id) => {
    const his = pickups.filter((p) => p.partnerId === id);
    return collectShare(id, his, sum(his, (p) => labour[pickups.indexOf(p)]!), pickupBill({ kg: sum(his, (p) => p.kg), rate: insideRate }), insideRate);
  });
}
/** The same for one that is saved. What went straight on a truck is shared on that truck. */
export const entryShares = (e: Entry): Share[] =>
  (e.kind !== 'StockIn' || e.status === 'Cancelled' || e.refId ? [] : stockShares(e.pickups, sum(Object.values(e.wages), (w) => w) + sum(e.costs, (c) => c.amount), e.insideRate));

/** Chosen on a purchase instead of a partner. */
export const ONLY_MINE = 'mine';
/**
 * Who shares a purchase, as it is saved with it: what was `chosen` on it, or else for a workshop what was `agreed` when it was saved, or
 * what holds today. A cash purchase has no `workshopId`, and is shared only when that is chosen.
 */
export function sharedWith(workshopId: string, people: Map<string, Person>, agreed: Pickup[] = [], chosen = ''): Pick<Pickup, 'partnerId' | 'partnerShare'> {
  const before = agreed.find((p) => p.workshopId === workshopId);
  const usual = !workshopId ? undefined : before ? before.partnerId : people.get(workshopId)?.partnerId;
  const partnerId = chosen || usual;
  if (!partnerId || partnerId === ONLY_MINE) return {};
  // One truck has one percentage for each partner, also for a workshop added to it later.
  return { partnerId, partnerShare: agreed.find((p) => p.partnerId === partnerId)?.partnerShare ?? people.get(partnerId)?.sharePercent ?? HALF };
}

/** Every rate is there, so a sale and a profit can be said. */
export const isPriced = (t: Pick<TruckFigures, 'drops' | 'pickups'>) => t.drops.length > 0 && t.drops.every((d) => d.rate > 0) && t.pickups.every((p) => p.rate > 0);

export function truckMoney(t: TruckFigures) {
  const sale = sum(t.drops, dropBill);
  /** How much of the load the buyer kept, from 0 to 1, and what of a cost is left on the truck. */
  const gone = backPart(t);
  const kept = 1 - gone;
  const left = (cost: number) => (kept === 1 ? cost : cost - Math.round(cost * gone));
  /** What the sawdust out of the warehouse had cost when it left, by whose it was. All yours while nothing there is shared. */
  const fromStock = stockKg(t);
  const sent = isStraight(t) ? [] : t.parts.length ? t.parts : [{ partnerId: null, percent: HALF, kg: fromStock, cost: Math.round((fromStock / KG_PER_MUNN) * t.avgCostPerMunn) }];
  const stockSent = sum(sent, (p) => p.cost);
  /** The same, less what came back. */
  const stockCost = sum(sent, (p) => left(p.cost));
  const sawdust = sum(t.pickups, (p) => left(pickupBill(p))) + stockCost;
  /** What the sawdust that came back had cost. */
  const back = sum(t.pickups, pickupBill) + stockSent - sawdust;
  const backRent = t.returned?.rent ?? 0;
  /** What it took to bring it to the buyer; `costs` has the labour of collecting too. */
  const sendCosts = t.loadingLabour + rentShare(t.rent, t.rentBy) + sum(t.otherCosts, (c) => c.amount) + backRent;
  const costs = sendCosts + t.collectCost;
  const whole = sale - sawdust - costs;

  // Two sides, with the inside price between them.
  const sides = t.pickups.length > 0 && hasPartner(t);
  const partners = sides || t.parts.some((p) => p.partnerId);
  const inside = sides ? pickupBill({ kg: pickedKg(t) * kept, rate: t.insideRate }) : 0;
  /** The sale after the truck's costs: the part of what came out of the warehouse, and of what was bought at the workshops. */
  const [stockTaking, pickedTaking] = splitBy(sale - sendCosts, isStraight(t) ? [0, 1] : t.pickups.length ? [fromStock, pickedKg(t)] : [1, 0]) as [number, number];
  const kgs = t.pickups.map((p) => p.kg);
  const moved = splitBy(inside, kgs);
  const labour = splitBy(t.collectCost, kgs);
  /** One line for each workshop: what it was bought for less what came back, its part of the labour, and what it was given at. */
  const collected = t.pickups.map((p, i) => ({ pickup: p, bill: left(pickupBill(p)), labour: labour[i]!, inside: moved[i]!, profit: moved[i]! - left(pickupBill(p)) - labour[i]! }));
  const supply = pickedTaking - inside;

  /** Out of a warehouse: whose sawdust it was, and what that part was sold for after the truck's costs. */
  const takings = splitBy(stockTaking, sent.map((p) => p.kg));
  const stockSides = sent.map((one, i) => {
    const part = { ...one, kg: one.kg * kept, cost: left(one.cost) };
    const profit = takings[i]! - part.cost;
    const share = part.partnerId ? partOf(profit, part.percent) : 0;
    return { part, taking: takings[i]!, profit, share, kept: profit - share };
  });

  const shares: Share[] = stockSides.filter((s) => s.part.partnerId).map(({ part, taking, profit, share }) =>
    ({ partnerId: part.partnerId!, role: 'Collect', percent: part.percent, kg: part.kg, profit, amount: share, pickups: [], labour: 0, inside: taking, insideRate: 0, back: 0 }));
  if (sides) {
    for (const id of partnersOf(t.pickups)) {
      const his = collected.filter((c) => c.pickup.partnerId === id);
      shares.push(collectShare(id, his.map((c) => c.pickup), sum(his, (c) => c.labour), sum(his, (c) => c.inside), t.insideRate, kept, sum(his, (c) => pickupBill(c.pickup) - c.bill)));
    }
    if (t.supplyPartnerId) shares.push({ partnerId: t.supplyPartnerId, role: 'Supply', percent: t.supplyShare, kg: pickedKg(t) * kept, profit: supply, amount: partOf(supply, t.supplyShare), pickups: [], labour: 0, inside, insideRate: t.insideRate, back: 0 });
  }
  const shared = sum(shares, (s) => s.amount);
  return { sale, sawdust, sent, stockSent, stockCost, back, backRent, costs, sendCosts, whole, partners, sides, stockTaking, pickedTaking, stockSides, inside, collected, collectProfit: sum(collected, (c) => c.profit), supply, shares, shared, /** Yours, after the partners. */ profit: whole - shared };
}

/** What a partner may have of his share now: as much of it as the buyer has paid of the sale. */
export const readyPart = (share: number, paid: number, sale: number) => (paid >= sale ? share : Math.floor((share * paid) / sale));

/**
 * How much of each drop of each truck is paid. What the buyer gave when it was sent is for that truck. All his other money pays the oldest
 * truck first, so what he still owes stands on the newest ones. A completed order has nothing open. `trucks` come newest saved first; `owes` is a buyer's balance today.
 */
export function paidDrops(trucks: Truck[], owes: (buyerId: string) => number): Map<string, number[]> {
  const left = new Map<string, number>();
  return new Map(newestFirst(trucks).map((t) => [t.id, t.drops.map((d) => {
    const bill = dropBill(d);
    const owed = left.get(d.buyerId) ?? Math.max(0, owes(d.buyerId));
    // What he gave for it is paid whatever he owes, and a sale that was paid on the spot has nothing open.
    const open = t.completed ? 0 : Math.max(0, Math.min(bill - dropPaid(t, d), owed));
    left.set(d.buyerId, owed - open);
    return bill - open;
  })]));
}
/** The same for each whole truck. */
export const paidOf = (trucks: Truck[], owes: (buyerId: string) => number) => new Map([...paidDrops(trucks, owes)].map(([id, drops]) => [id, sum(drops, (paid) => paid)]));
const newestFirst = (trucks: Truck[]) => trucks.filter((t) => !t.cancelled).sort((a, b) => b.day.localeCompare(a.day));

/** One share of a partner: of a truck, or of a stock in, which has no `truck`. */
export interface PartnerRow {
  id: string; day: string; truck?: Truck; share: Share;
  /** Of his share, what he may have now: all of it for a stock in, and for a truck what the buyer's money has made ready. The rest waits. */
  ready: number;
  /** Of what is ready, what he has not been paid. */
  due: number;
}
/** A partner's shares, newest first; `trucks` and `stockIns` come newest saved first. What was paid to him pays the oldest one first too. */
export function partnerRows(p: Person, trucks: Truck[], paid: Map<string, number>, stockIns: Entry[] = []): PartnerRow[] {
  const his = (shares: Share[]) => shares.filter((share) => share.partnerId === p.id);
  const bought = stockIns.flatMap((e) => his(entryShares(e)).map((share) => ({ id: e.id, day: e.day, share, ready: share.amount })));
  const sent = newestFirst(trucks).flatMap((truck) => {
    const { shares, sale } = truckMoney(truck);
    return his(shares).map((share) => ({ id: truck.id, day: truck.day, truck, share, ready: readyPart(share.amount, paid.get(truck.id) ?? 0, sale) }));
  });
  const rows = [...bought, ...sent].sort((a, b) => b.day.localeCompare(a.day));
  let left = Math.max(0, p.balance - waitingOf(rows));
  return rows.map((row) => { const due = Math.min(row.ready, left); left -= due; return { ...row, due }; });
}
const waitingOf = (rows: { share: Share; ready: number }[]) => sum(rows, (row) => row.share.amount - row.ready);

/** What waits for the buyers' money, for each partner. */
export function waitingFor(partners: Person[], trucks: Truck[], paid: Map<string, number>): Map<string, number> {
  return new Map(partners.map((p) => [p.id, waitingOf(partnerRows(p, trucks, paid))]));
}
