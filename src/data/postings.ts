import { dayMonth, fullDay, munn, rs, today } from './format';
import { sameNames } from './names';
import { type Entry, advanceLeft, blankPerson, cashPaid, HALF, isDirect, KG_PER_MUNN, onAccount, pickupBill, ratePerMunn, restOf, sum, truckTitle, typeLabel, UserError, weOweMore } from './model';
import type { Cost, EntryKind, EntryStatus, Measure, PayMethod, Person, Pickup, RentBy, Truck, TruckDrop, Warehouse } from './model';
import { leftOf, lotDeltas, lotsOf, movedTo, noneTaken, ownBusinessId, ownBusinessPerson, type Lot, type LotDelta, type StockPart, type Taken } from './lots';
import { wageIn } from './stock_cost';
import { allBack, backKg, backPart, billKg, dropBill, dropPaid, entryShares, fullBill, stockKg, truckMoney, truckTo, type Share } from './truck_money';

/** Changes to one person's running totals; every field is added. */
export type PersonDelta = Partial<Record<'balance' | 'advanceGiven' | 'advanceUsed' | 'wagesEarned' | 'wagesSettled' | 'sold' | 'received', number>>;
export interface LedgerPost { personId: string; title: string; detail: string; change: number; measure: Measure; hasSlip: boolean; /** Cash given on the spot; the balance does not move. */ paid?: number }

/**
 * Everything one save changes, worked out once from what was typed. Line for line the same rules as the
 * Android app's Postings.kt: both write to one database, so a change here must be made there too.
 */
export interface Posting {
  kind: EntryKind; title: string; detail: string; amount: number; weightKg: number; day: string; warehouseId: string | null;
  status: EntryStatus; photos: string[]; refId: string | null; people: Record<string, PersonDelta>; ledger: LedgerPost[];
  /** Warehouse id: kg added (negative = taken out). */
  stock: Record<string, number>;
  /** Warehouse id: what that stock cost, with the same sign. What arrives, or is taken back, changes the average cost there. */
  cost: Record<string, number>;
  /** Shared sawdust left with its own cost, so what stays has another average. */
  exact: boolean;
  /** What it takes from the lots, and the lots it leaves (lots.ts). */
  lots: Record<string, LotDelta>; newLots: ReturnType<typeof lotsOf>;
  /** When the first of the entries it takes the place of was saved, in ms: its lots keep their turn. */
  firstSaved?: number;
  cash: number;
  /** Counters of months/{yyyy-MM}; a dot makes a nested map ("byCity.{city id}"). */
  month: Record<string, number>;
  payload: Record<string, unknown>;
  /** Who it is about besides the `people` whose figures it moves. */
  personIds?: string[];
}

const posting = (part: Partial<Posting> & Pick<Posting, 'kind' | 'title'>): Posting => ({
  detail: '', amount: 0, weightKg: 0, day: today(), warehouseId: null, status: 'Done', photos: [], refId: null,
  people: {}, ledger: [], stock: {}, cost: {}, exact: false, lots: {}, newLots: [], cash: 0, month: {}, payload: {}, ...part,
});
const line = (personId: string, title: string, detail: string, change: number, measure: Measure = 'Balance', hasSlip = false): LedgerPost =>
  ({ personId, title, detail, change, measure, hasSlip });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const MAX_AMOUNT = 100_000_000;

function notFuture(day: string) {
  if (day > today()) throw new UserError('The date cannot be after today.', 'day');
}
function sane(amount: number, field: string) {
  if (amount >= MAX_AMOUNT) throw new UserError('That is too much. Check the amount.', field);
}
function addDelta(all: Record<string, PersonDelta>, id: string, more: PersonDelta) {
  const now: PersonDelta = { ...all[id] };
  for (const key of Object.keys(more) as (keyof PersonDelta)[]) now[key] = (now[key] ?? 0) + (more[key] ?? 0);
  all[id] = now;
}

export function checkDuplicate(person: Person, others: Person[]) {
  const last10 = (phone: string) => phone.replace(/\D/g, '').slice(-10);
  const phone = last10(person.phone);
  for (const other of others) {
    if (other.id === person.id) continue;
    if (sameNames(other.names, person.names) && other.cityId === person.cityId) throw new UserError(`${other.name} in ${other.city} is already added. Open them from People.`, 'name');
    if (phone.length === 10 && last10(other.phone) === phone) throw new UserError(`This phone is already saved for ${other.name}.`, 'phone');
  }
}

export interface StockInDraft { warehouseId: string; day: string; labourerIds: string[]; pickups: Pickup[]; costs: Cost[]; slipPhotos: string[]; note: string;
  /** The saved entry this one takes the place of; none for a new stock in. */
  changes?: string;
}

/**
 * It can be changed on its own page. Not what is on a truck (the truck is changed), what came from another business of yours (it is
 * saved in both), or what a partner already got his share of when it was bought.
 */
export const mayChange = (e: Entry) => e.kind === 'StockIn' && e.status !== 'Cancelled' && !e.refId && !entryShares(e).length && !e.pickups.some((p) => ownBusinessId({ id: p.workshopId }));

/**
 * Before `old` is changed: what already left its warehouse `from` cannot be taken out of it. `kg` is what stays there of it, and `ids`
 * are its own among the `lots`; a stock in from before there were lots has none, and counts as the last to leave.
 */
export function checkChange(old: Entry, from: Warehouse | undefined, kg: number, lots: Lot[], ids: string[]) {
  if (!mayChange(old)) throw new UserError('Cancel this entry and save it again.');
  const had = sum(old.pickups, (p) => p.kg);
  if (!from || kg >= had) return;
  const gone = Math.min(had, Math.max(0, had - (ids.length ? leftOf(lots, from, ids) : from.stockKg)));
  if (kg < gone - 0.001) throw new UserError(`${munn(gone)} munn of this stock already left ${from.name}.`);
}

/**
 * A cash purchase that is not fully paid needs a saved person to owe. Finds that seller among "Others" by name or
 * phone, or makes a new one. Gives the draft pointing at them, and the people still to be saved.
 */
export function resolveSellers<Draft extends { pickups: Pickup[] }>(d: Draft, people: Person[], into: Pick<Warehouse, 'city' | 'cityId' | 'cityNames'>, newId: () => string): { draft: Draft; added: Person[] } {
  const added: Person[] = [];
  const digits = (text: string) => text.replace(/\D/g, '').slice(-10);
  const pickups = d.pickups.map((p) => {
    if (!isDirect(p) || p.paidCash) return p;
    const name = p.seller!.trim();
    if (!name) throw new UserError("Type the seller's name to pay later");
    const phone = digits(p.sellerPhone ?? '');
    const all = [...people, ...added];
    const names = { en: name, ur: '' };
    let seller = all.find((o) => o.type === 'Other' && (sameNames(o.names, names) || (phone.length === 10 && digits(o.phone) === phone)));
    if (!seller) {
      const other = all.find((o) => sameNames(o.names, names) && o.cityId === into.cityId);
      if (other) throw new UserError(`${other.name} is already saved as a ${typeLabel[other.type].toLowerCase()}. Add a surname or area to the seller's name.`);
      seller = { ...blankPerson, id: newId(), name, names, type: 'Other', city: into.city, cityId: into.cityId, cityNames: into.cityNames, phone: (p.sellerPhone ?? '').trim() };
      // Without a field, so the message shows above the button.
      try { checkDuplicate(seller, all); } catch (error) { throw new UserError(error instanceof Error ? error.message : ''); }
      added.push(seller);
    }
    return { ...p, workshopId: seller.id };
  });
  return { draft: { ...d, pickups }, added };
}

/** The saved fields. A cash seller paid on the spot has no id: the key is left out, exactly as the app does. */
export const pickupFields = (p: Pickup) => ({
  ...(p.workshopId && { workshopId: p.workshopId }), kg: p.kg, rate: p.rate, photos: p.photos, ...(isDirect(p) && { seller: p.seller!.trim() }),
  ...(p.sellerPhone?.trim() && { sellerPhone: p.sellerPhone.trim() }), ...(p.paidCash && { paidCash: true }), ...(p.paidPart !== undefined && { paidPart: p.paidPart }),
  ...(p.partnerId && { partnerId: p.partnerId, partnerShare: p.partnerShare ?? HALF }),
});

const rates = (pickups: Pickup[] = [], drops: TruckDrop[] = []) =>
  [...pickups.filter((p) => !isDirect(p)).map((p) => [p.workshopId, p.rate] as const), ...drops.map((d) => [d.buyerId, d.rate] as const)];

/** Workshops of a stock in, or buyers of a truck, whose rate is not their usual one: [id, new rate]. It becomes the usual rate. One that was `agreed` on the stock in or truck being changed is no new one. */
export function newRates({ pickups = [], drops = [] }: Partial<Pick<Truck, 'pickups' | 'drops'>>, people: Map<string, Person>, agreed: Partial<Pick<Truck, 'pickups' | 'drops'>> = {}): [string, number][] {
  const used = rates(pickups, drops);
  const before = rates(agreed.pickups, agreed.drops);
  return [...new Map(used.filter(([, rate]) => rate > 0))].filter(([id, rate]) => { const person = people.get(id); return person !== undefined && ratePerMunn(person) !== rate && !before.some(([known, was]) => known === id && was === rate); });
}

/** A partner's line in his ledger: what of, and how it was worked out. */
const shareLine = (what: string, s: Share) => line(s.partnerId, `${what} · ${munn(s.kg)} munn`, `${s.percent}% of ${rs(Math.max(0, s.profit))}`, s.amount);

/** Without a warehouse the sawdust went straight on truck `onto`, and is shared there. `old` is the one it takes the place of. */
export function stockIn(d: StockInDraft, people: Map<string, Person>, warehouse: Warehouse | null, kgPerMunn: number, onto?: Truck, old?: Entry): Posting {
  if (!d.pickups.length) throw new UserError('Add at least one pick-up', 'pickups');
  if (d.pickups.some((p) => !p.paidCash && !p.workshopId)) throw new UserError("Type the seller's name to pay later");
  if (d.pickups.some((p) => p.paidPart !== undefined && (p.paidPart <= 0 || p.paidPart >= pickupBill(p)))) throw new UserError('The part paid now must be less than the bill.');
  notFuture(d.day);
  const kg = sum(d.pickups, (p) => p.kg);
  const deltas: Record<string, PersonDelta> = {};
  const lines: LedgerPost[] = [];
  const collectors = d.labourerIds.length ? plural(d.labourerIds.length, 'labourer') : '';
  for (const id of new Set(d.pickups.map((p) => p.workshopId).filter(Boolean))) {
    const mine = d.pickups.filter((p) => p.workshopId === id);
    const workshop = (people.get(id)?.type ?? 'Workshop') === 'Workshop';
    const owed = sum(mine, onAccount);
    const paid = sum(mine, cashPaid);
    // A workshop's balance is its advance with us; anyone else's is what we owe them.
    const change = workshop ? 0 - owed : owed;
    addDelta(deltas, id, workshop ? { balance: change, advanceUsed: owed } : { balance: change });
    const detail = [collectors, paid > 0 && (owed > 0 ? 'part paid in cash' : 'paid in cash')].filter(Boolean).join(' · ');
    lines.push({ ...line(id, `Stock in · ${munn(sum(mine, (p) => p.kg))} munn`, detail, change, workshop ? 'AdvanceLeft' : 'Balance',
      d.slipPhotos.length > 0 || mine.some((p) => p.photos.length > 0)), ...(paid > 0 && { paid }) });
  }
  // Labourers of one stock in collect together, so each is paid for an equal share.
  let wages = 0;
  for (const id of d.labourerIds) {
    const share = kg / d.labourerIds.length;
    const wage = wageIn(old, id, people.get(id), share, kgPerMunn);
    wages += wage;
    addDelta(deltas, id, { balance: wage, wagesEarned: wage });
    lines.push(line(id, 'Wages · stock in', `${munn(share)} munn`, wage));
  }
  const bills = sum(d.pickups, pickupBill);
  const costs = sum(d.costs, (c) => c.amount);
  // His share is worked out when it is sold, and that needs what it cost.
  if (d.pickups.some((p) => p.partnerId && p.rate <= 0)) throw new UserError('Type the rate');
  const month: Record<string, number> = { bought: bills, boughtKg: kg, wages, costs };
  for (const p of d.pickups) {
    const key = 'byCity.' + (people.get(p.workshopId)?.cityId || 'Other');
    month[key] = (month[key] ?? 0) + p.kg;
  }
  const workshops = new Set(d.pickups.filter((p) => !isDirect(p)).map((p) => p.workshopId)).size;
  const own = d.pickups.filter((p) => ownBusinessId({ id: p.workshopId })).map((p) => p.seller ?? '');
  const direct = d.pickups.filter(isDirect).length - own.length;
  return posting({
    kind: 'StockIn', title: `Stock in · ${munn(kg)} munn`,
    detail: [warehouse ? warehouse.city : onto ? truckTitle(onto) : 'Truck', workshops > 0 && plural(workshops, 'workshop'), ...own, direct > 0 && plural(direct, 'cash purchase'),
      d.labourerIds.map((id) => people.get(id)?.name ?? 'Labourer').join(', ')].filter(Boolean).join(' · '),
    amount: -(bills + costs), weightKg: kg, day: d.day, warehouseId: warehouse?.id ?? null, refId: onto?.id ?? null, photos: [...d.slipPhotos, ...d.pickups.flatMap((p) => p.photos)],
    people: deltas, ledger: lines, stock: warehouse ? { [warehouse.id]: kg } : {},
    cost: warehouse ? { [warehouse.id]: bills + wages + costs } : {}, newLots: warehouse ? lotsOf(d.pickups, wages + costs, warehouse.id, d.day) : [], cash: -(costs + sum(d.pickups, cashPaid)), month,
    payload: { pickups: d.pickups.map(pickupFields), costs: d.costs, labourerIds: d.labourerIds, note: d.note },
  });
}

export interface TruckDraft {
  /** Set when a truck is being changed. */
  id?: string;
  warehouseId: string; number: string; driver: string; ownerId: string | null; kg: number; drops: TruckDrop[]; loadingLabour: number;
  rent: number; rentBy: RentBy; otherCosts: Cost[]; slipPhotos: string[]; day: string;
  /** Bought at these workshops for this truck; the rest comes out of `warehouseId`, which is '' when nothing does. */
  pickups: Pickup[]; collectCost: number; insideRate: number; supplyPartnerId: string | null; supplyShare: number;
}

/** The part of a truck that only one with sawdust from the workshops has, empty. */
export const fromStock = { pickups: [], collectCost: 0, insideRate: 0, supplyPartnerId: null, supplyShare: HALF } satisfies Partial<TruckDraft>;

export const newTruck = (id: string, d: TruckDraft, warehouse: Warehouse | null, time: string, parts: StockPart[] = []): Truck => ({
  id, number: d.number.trim().toUpperCase(), warehouseId: d.warehouseId, ownerId: d.ownerId, driver: d.driver.trim(), kg: d.kg, drops: d.drops,
  loadingLabour: d.loadingLabour, rent: d.rent, rentBy: d.rentBy, otherCosts: d.otherCosts, avgCostPerMunn: Math.round(warehouse?.avgCostPerMunn ?? 0),
  step: 'OnRoad', day: d.day, time, photos: d.slipPhotos, pickups: d.pickups, collectCost: d.collectCost, insideRate: d.insideRate, supplyPartnerId: d.supplyPartnerId, supplyShare: d.supplyShare, cancelled: false, parts, soldTo: null, paidNow: false, completed: null, returned: null, serial: 0,
});

/** `old` with what was changed: it keeps its time, whether it has arrived, its photos and the cost it was sent at. */
export const changedTruck = (old: Truck, d: TruckDraft, warehouse: Warehouse | null, parts: StockPart[] = []): Truck => ({
  ...newTruck(old.id, d, warehouse, old.time, parts), step: old.step, photos: [...old.photos, ...d.slipPhotos],
  avgCostPerMunn: !warehouse ? 0 : old.warehouseId === warehouse.id ? old.avgCostPerMunn : Math.round(warehouse.avgCostPerMunn),
});

/** What a buyer weighed of his drop, and whether he pays for that weight or for what was sent. */
export interface DropWeight { kg: number; byFactory: boolean }

/** A completed order stays as it is. */
export function checkOpen(t: Truck) {
  if (t.completed) throw new UserError('This order is completed. Reopen it first.');
}

/** The truck reached the factory: `weights` has what each buyer weighed and which weight he pays for. */
export function reached(t: Truck, weights: DropWeight[]): Truck {
  checkOpen(t);
  checkOut(t);
  if (weights.length !== t.drops.length || weights.some((w) => w.kg <= 0)) throw new UserError('Type the weight', 'kg');
  const drops = t.drops.map((d, i) => ({ ...d, receivedKg: weights[i]!.kg, byFactory: weights[i]!.byFactory }));
  for (const d of drops) sane(fullBill(d), 'kg');
  return { ...t, step: 'Delivered', drops };
}

/** The box of what is taken for the drop at this place. */
export const netField = (at: number) => `net:${at}`;

/**
 * The order is finished: each buyer pays the `nets` amount for his drop and the rest of the bill is let go. `paid` is what
 * he has paid of it so far; `now` is what he gives now, for each drop.
 */
export function completed(t: Truck, nets: number[], paid: number[], day = today()): { truck: Truck; now: number[] } {
  checkOpen(t);
  if (t.cancelled || t.soldTo) throw new UserError('This truck was cancelled.');
  if (allBack(t)) throw new UserError('All of it came back.');
  if (!t.drops.length || t.drops.some((d) => d.rate <= 0)) throw new UserError('Type the rate');
  t.drops.forEach((d, i) => {
    if (nets[i]! <= 0) throw new UserError('Type the amount', netField(i));
    if (nets[i]! > fullBill(d)) throw new UserError('It cannot be more than the bill.', netField(i));
    if (nets[i]! < paid[i]!) throw new UserError(`${rs(paid[i]!)} is already received.`, netField(i));
  });
  return {
    truck: { ...t, step: 'Delivered', drops: t.drops.map((d, i) => ({ ...d, less: fullBill(d) - nets[i]! })), completed: { day, payments: [], lessBefore: t.drops.map((d) => d.less) } },
    now: nets.map((net, i) => net - paid[i]!),
  };
}

/** The order is open again. The money that was taken stays; what was let go to complete it is owed again. */
export function reopened(t: Truck): Truck {
  const done = t.completed;
  if (!done) throw new UserError('This order is open.');
  return { ...t, completed: null, drops: t.drops.map((d, i) => ({ ...d, less: done.lessBefore[i] ?? 0 })) };
}

/** Before anything else of `t` is changed: what came back is in the stock already. */
export function checkOut(t: Truck) {
  if (t.returned) throw new UserError('This truck came back. Cancel its return in the Day book first.');
}

/** `t` came back with `backs` kg of each buyer's part, into warehouse `into`; `byBuyer`: he cancelled the order. He pays only for what he kept. */
export function returned(t: Truck, backs: number[], rent: number, into: string, byBuyer = false, day = today()): Truck {
  checkOpen(t);
  checkOut(t);
  if (t.cancelled || t.soldTo) throw new UserError('This truck was cancelled.');
  if (backs.length !== t.drops.length || backs.every((kg) => kg <= 0)) throw new UserError('Type the weight', 'kg');
  t.drops.forEach((d, i) => { if (backs[i]! > Math.max(d.kg, d.receivedKg ?? 0) + 0.001) throw new UserError('It is more than you sent.', 'kg'); });
  sane(rent, 'rent');
  return { ...t, step: 'Delivered', drops: t.drops.map((d, i) => ({ ...d, backKg: backs[i]! })), returned: { day, rent, warehouseId: into, byBuyer } };
}

/** What came back of `t` goes into the warehouse: at what it had cost, and shared with the partners it was bought with. The workshops are not in it: their bills stay. */
export function cameBack(t: Truck, people: Map<string, Person>, into: Warehouse): Posting {
  const what = t.returned!;
  const money = truckMoney(t);
  const back = (cost: number) => Math.round(cost * backPart(t));
  const parts: StockPart[] = [...t.pickups.map((p) => ({ partnerId: p.partnerId ?? null, percent: p.partnerShare ?? HALF, kg: p.kg, cost: pickupBill(p) })), ...money.sent];
  const whole = sum(parts, (p) => p.kg);
  const owners = new Map<string, StockPart[]>();
  for (const p of parts) { const key = p.partnerId ? `${p.partnerId} ${p.percent}` : ''; owners.set(key, [...(owners.get(key) ?? []), p]); }
  const kg = backKg(t);
  const newLots = [...owners.values()].map((list) => {
    const { partnerId, percent } = list[0]!;
    return { warehouseId: into.id, day: what.day, partnerId, percent, kg: (sum(list, (p) => p.kg) / whole) * kg, cost: partnerId ? sum(list, (p) => back(p.cost)) : 0 };
  });
  return posting({
    kind: 'Move', title: `Returned from ${truckTo(t, people)}`, amount: 0 - what.rent, weightKg: kg, day: what.day, warehouseId: into.id, refId: t.id,
    stock: { [into.id]: kg }, cost: { [into.id]: money.back }, newLots, cash: 0 - what.rent, month: what.rent > 0 ? { costs: what.rent } : {},
    payload: { returned: true }, personIds: [...new Set(t.drops.map((d) => d.buyerId))],
  });
}

/** What came back of `t` can only be taken back while it is there. */
export function checkStillThere(t: Truck, from: Warehouse | undefined) {
  if (t.returned && from && from.stockKg < backKg(t) - 0.001) throw new UserError(`The sawdust that came back already left ${from.name}.`);
}

/** `t` as it was before it came back. The sawdust must still be in `from` to go out again. */
export function notReturned(t: Truck, from: Warehouse | undefined): Truck {
  checkOpen(t);
  checkStillThere(t, from);
  return { ...t, drops: t.drops.map((d) => ({ ...d, backKg: 0 })), returned: null };
}

/** Money of a completed order cannot be changed: what was taken to complete it, or what this buyer gave while it was open. */
export function checkPayment(entry: Pick<Entry, 'id' | 'personIds' | 'day'>, trucks: Truck[]) {
  const order = trucks.find((t) => t.completed && !t.cancelled && (t.completed.payments.includes(entry.id)
    || (t.drops.some((d) => entry.personIds.includes(d.buyerId)) && entry.day >= t.day && entry.day < t.completed.day)));
  if (order) throw new UserError(`This money is in the completed order of ${dayMonth(order.day)}. Reopen that order first.`);
}

/** What was bought at the workshops for a truck, as a stock in that went into no warehouse. */
export const purchaseOf = (t: Truck): StockInDraft => ({
  warehouseId: '', day: t.day, labourerIds: [], pickups: t.pickups, costs: t.collectCost > 0 ? [{ label: 'Labour, rickshaw', amount: t.collectCost }] : [], slipPhotos: [], note: '',
});

/** The sale and what it took to send it. What was bought at the workshops for it is a stock in of its own (see `purchaseOf`). */
export function truck(t: Truck, people: Map<string, Person>, warehouse: Warehouse | null, taken: Taken = noneTaken): Posting {
  notFuture(t.day);
  if (warehouse && stockKg(t) > warehouse.stockKg + 0.001) throw new UserError(`Only ${munn(warehouse.stockKg)} munn in ${warehouse.name}`, 'kg');
  const money = truckMoney(t);
  if (money.sides && t.insideRate <= 0) throw new UserError('Type the price to your own business', 'insideRate');
  if (t.pickups.some((p) => p.rate <= 0)) throw new UserError('Type the rate');
  const delivered = t.step === 'Delivered';
  const number = t.soldTo || !t.number ? '' : `${t.number} · `;
  // In a buyer's account the line says which of his trucks it was.
  const which = t.serial > 0 ? `#${t.serial} · ` : '';
  // The way back is paid on the day it came back, by an entry of its own (see `cameBack`).
  const costs = money.sendCosts - money.backRent;
  const left = restOf(t.kg, backKg(t));
  const deltas: Record<string, PersonDelta> = {};
  const month: Record<string, number> = {
    sales: money.sale, soldKg: left, trucks: t.soldTo ? 0 : 1, profit: money.profit, costs, ...(money.shared > 0 && { shares: money.shared }),
    [`weekly.${Math.min(3, Math.floor((Number(t.day.slice(8)) - 1) / 7))}`]: money.profit,
  };
  for (const drop of t.drops) {
    const paid = dropPaid(t, drop);
    addDelta(deltas, drop.buyerId, { balance: dropBill(drop) - paid, received: paid, sold: dropBill(drop) });
    const key = 'topBuyers.' + (people.get(drop.buyerId)?.name ?? drop.buyerId);
    month[key] = (month[key] ?? 0) + dropBill(drop);
  }
  for (const share of money.shares) addDelta(deltas, share.partnerId, { balance: share.amount, wagesEarned: share.amount });
  return posting({
    kind: 'Truck', title: t.soldTo ? truckTitle(t) : truckTo(t, people),
    detail: t.soldTo ? `${munn(t.kg)} munn · ${t.paidNow ? 'paid in cash' : 'to be paid'}` : `${number}${munn(t.kg)} munn to ${plural(t.drops.length, 'buyer')} · ${delivered ? 'delivered' : 'on road'}`,
    amount: money.sale, weightKg: -left, day: t.day, warehouseId: warehouse?.id ?? null, status: delivered ? 'Done' : 'OnRoad', refId: t.id, photos: t.photos, people: deltas,
    ledger: [
      ...t.drops.map((d) => ({ ...line(d.buyerId, `${t.soldTo ? truckTitle(t) : 'Sawdust'} · ${munn(billKg(d))} munn`, [`${which}${number}Rs ${d.rate} per munn`, d.less > 0 && `${rs(d.less)} less`, (d.backKg ?? 0) > 0 && `${munn(d.backKg!)} munn came back`].filter(Boolean).join(' · '), dropBill(d) - dropPaid(t, d), 'Balance', t.photos.length > 0), ...(dropPaid(t, d) > 0 && { paid: dropPaid(t, d) }) })),
      ...money.shares.map((s) => shareLine(truckTitle(t), s)),
    ],
    stock: warehouse ? { [warehouse.id]: -stockKg(t) } : {}, cost: warehouse ? { [warehouse.id]: -money.stockSent } : {}, exact: t.parts.length > 0, lots: lotDeltas(taken), cash: sum(t.drops, (d) => dropPaid(t, d)) - costs, month,
    // With other sawdust on the truck, less than all of it left the warehouse.
    payload: stockKg(t) > 0 && t.pickups.length ? { stockKg: stockKg(t) } : {},
  });
}

/** What a sale to another business of yours saves in both: sold here, bought there. */
export interface SaleDraft { warehouseId: string; day: string; kg: number; rate: number; paidNow: boolean; toBusinessId: string; toBusinessName: string; toWarehouseId: string }

/** The sale in this business: like a truck that arrived at once, with no truck. */
export function sale(id: string, d: SaleDraft, warehouse: Warehouse, taken: Taken, time: string): Truck {
  if (d.kg <= 0) throw new UserError('Type the weight', 'kg');
  if (d.rate <= 0) throw new UserError('Type the rate');
  const drops = [{ buyerId: ownBusinessPerson(d.toBusinessId), kg: d.kg, rate: d.rate, receivedKg: null, paid: 0, less: 0 }];
  return {
    ...newTruck(id, { ...fromStock, warehouseId: warehouse.id, number: '', driver: '', ownerId: null, kg: d.kg, drops, loadingLabour: 0, rent: 0, rentBy: 'Me', otherCosts: [], slipPhotos: [], day: d.day }, warehouse, time, taken.parts),
    number: d.toBusinessName, step: 'Delivered', soldTo: d.toBusinessId, paidNow: d.paidNow,
  };
}

/** The same sale in the business that bought it: a stock in from this one. */
export const saleAsStockIn = (d: SaleDraft, businessId: string, businessName: string): StockInDraft => ({
  warehouseId: d.toWarehouseId, day: d.day, labourerIds: [], costs: [], slipPhotos: [], note: '',
  pickups: [{ workshopId: ownBusinessPerson(businessId), kg: d.kg, rate: d.rate, photos: [], seller: businessName, ...(d.paidNow && { paidCash: true }) }],
});

export interface PaymentDraft {
  personId: string; moneyIn: boolean; amount: number; method: PayMethod; isAdvance: boolean; photos: string[]; day: string;
  /** The saved entry this one takes the place of; none for a new payment. */
  changes?: string;
}

/** The same payment as the other business sees it: what one gives, the other takes. */
export const mirrored = ({ changes: _changes, ...d }: PaymentDraft, businessId: string): PaymentDraft => ({ ...d, personId: ownBusinessPerson(businessId), moneyIn: !d.moneyIn, isAdvance: false, photos: [] });

/** A payment or an advance, which can be changed on the page it was made on. */
export const isPayment = (e: Entry) => ['MoneyIn', 'MoneyOut', 'Advance'].includes(e.kind) && e.personIds.length === 1;
/** What was typed for a saved payment. */
export const paymentOf = (e: Entry): PaymentDraft => ({
  personId: e.personIds[0]!, moneyIn: e.kind === 'MoneyIn', amount: Math.abs(e.amount), method: e.method ?? 'Cash', isAdvance: e.kind === 'Advance', photos: e.photos, day: e.day, changes: e.id,
});
/** The person as if this payment had never been saved: changing it counts from there. */
export function without(d: PaymentDraft, p: Person): Person {
  const { balance = 0, advanceGiven = 0, advanceUsed = 0, received = 0, wagesSettled = 0 } = payment(d, p).people[p.id]!;
  return { ...p, balance: p.balance - balance, advanceGiven: p.advanceGiven - advanceGiven, advanceUsed: p.advanceUsed - advanceUsed, received: p.received - received, wagesSettled: p.wagesSettled - wagesSettled };
}

export function payment(d: PaymentDraft, p: Person): Posting {
  if (d.amount <= 0) throw new UserError('Type the amount', 'amount');
  sane(d.amount, 'amount');
  notFuture(d.day);
  const advance = d.isAdvance && !d.moneyIn;
  const change = d.moneyIn ? weOweMore(p, d.amount) : -weOweMore(p, d.amount);
  const delta: PersonDelta = { balance: change };
  if (advance) delta.advanceGiven = d.amount;
  else if (p.type === 'Buyer' && d.moneyIn) delta.received = d.amount;
  else if (p.type === 'Workshop' && d.moneyIn) delta.advanceUsed = d.amount;
  else if ((p.type === 'Labourer' || p.type === 'Partner') && !d.moneyIn) delta.wagesSettled = d.amount;
  const how = d.method.toLowerCase();
  const signed = d.moneyIn ? d.amount : -d.amount;
  return posting({
    kind: d.moneyIn ? 'MoneyIn' : advance ? 'Advance' : 'MoneyOut',
    title: (d.moneyIn ? 'Payment from ' : advance ? 'Advance to ' : 'Payment to ') + p.name, detail: how, amount: signed, day: d.day, photos: d.photos,
    people: { [p.id]: delta },
    ledger: [line(p.id, `${advance ? 'Advance given' : d.moneyIn ? 'Payment taken' : 'Payment given'} · ${how}`, d.photos.length ? 'Receipt photo' : '', change,
      advance && p.type === 'Workshop' ? 'AdvanceLeft' : 'Balance', d.photos.length > 0)],
    cash: d.method === 'Cash' ? signed : 0, payload: { method: d.method },
  });
}

/** Checked before the workshop is created, so its first advance is saved in the same batch. */
export function initialAdvance(p: Person, amount: number): Posting | null {
  if (amount === 0) return null;
  if (p.type !== 'Workshop' || amount < 0) throw new UserError('Check the advance amount.', 'advanceNow');
  sane(amount, 'advanceNow');
  return payment({ personId: p.id, moneyIn: false, amount, method: 'Cash', isAdvance: true, photos: [], day: today() }, p);
}

export function wages(p: Person, fromAdvance: number, cash: number): Posting {
  if (fromAdvance > advanceLeft(p)) throw new UserError(`Only ${rs(advanceLeft(p))} advance is left`, 'fromAdvance');
  const total = fromAdvance + cash;
  if (total <= 0 || fromAdvance < 0 || cash < 0) throw new UserError('Type the amount', 'cash');
  sane(total, 'cash');
  // The advance already lowered his balance when it was given, so only the cash moves it now.
  return posting({
    kind: 'Wages', title: `Wages paid · ${p.name}`, detail: fromAdvance > 0 ? 'cut from advance' : 'cash', amount: -cash,
    people: { [p.id]: { balance: -cash, advanceUsed: fromAdvance, wagesSettled: total } },
    ledger: [line(p.id, 'Wages paid', fromAdvance > 0 ? `${rs(fromAdvance)} from advance` : 'cash', -cash)], cash: -cash,
  });
}

export interface ExpenseDraft {
  typeId: string; amount: number; warehouseId: string | null; truckId: string | null; paidNow: boolean; photos: string[]; day: string;
}

export function expense(d: ExpenseDraft, typeName: string, paidTo: Person | undefined): Posting {
  if (d.amount <= 0) throw new UserError('Type the amount', 'amount');
  sane(d.amount, 'amount');
  notFuture(d.day);
  if (!d.paidNow && !paidTo) throw new UserError('Choose who you will pay', 'paidToId');
  const owed = !d.paidNow && paidTo ? weOweMore(paidTo, d.amount) : null;
  return posting({
    kind: 'Expense', title: [typeName, paidTo?.name.split(' ')[0]].filter(Boolean).join(' · '), detail: d.paidNow ? 'cash' : 'pay later',
    amount: -d.amount, day: d.day, warehouseId: d.warehouseId, status: d.paidNow ? 'Paid' : 'Unpaid', photos: d.photos, refId: d.truckId,
    people: paidTo && owed !== null ? { [paidTo.id]: { balance: owed, ...(paidTo.type === 'Workshop' && { advanceUsed: d.amount }) } } : {},
    ledger: paidTo && owed !== null ? [line(paidTo.id, typeName, 'to pay', owed)] : [], cash: d.paidNow ? -d.amount : 0,
    month: { expenses: d.amount, [`costsByType.${typeName}`]: d.amount, profit: -d.amount }, payload: { typeId: d.typeId },
  });
}

export function move(from: Warehouse, to: Warehouse, kg: number, truckNumber: string, cost: number, photos: string[], taken: Taken = noneTaken): Posting {
  if (from.id === to.id) throw new UserError('Choose two different warehouses', 'toId');
  if (kg <= 0) throw new UserError('Type the weight', 'weight');
  if (kg > from.stockKg) throw new UserError(`Only ${munn(from.stockKg)} munn in ${from.name}`, 'weight');
  // Stock whose cost is not known counts as the stock it joins.
  const worth = taken.parts.length ? sum(taken.parts, (p) => p.cost) : (kg / KG_PER_MUNN) * (from.avgCostPerMunn || to.avgCostPerMunn);
  return posting({
    kind: 'Move', title: `Moved to ${to.city}`, detail: truckNumber ? `truck ${truckNumber}` : '', amount: cost ? -cost : 0, weightKg: -kg, warehouseId: from.id, photos,
    stock: { [from.id]: -kg, [to.id]: kg }, cash: cost ? -cost : 0, payload: { toWarehouseId: to.id },
    cost: { [from.id]: -worth, [to.id]: worth + cost }, exact: taken.parts.length > 0, lots: lotDeltas(taken), newLots: movedTo(taken, to.id, cost),
    month: cost > 0 ? { costs: cost } : {},
  });
}

export function correction(w: Warehouse, countedKg: number, reason: string, photos: string[]): Posting {
  const diff = countedKg - w.stockKg;
  return posting({
    kind: 'Correction', title: `Correction: sawdust ${reason.toLowerCase()}`, detail: 'after weighing', weightKg: diff, warehouseId: w.id, photos,
    stock: { [w.id]: diff }, payload: { countedKg, reason },
  });
}

export const openingLine = (personId: string, opening: number) => line(personId, 'Opening balance', 'before the app', opening);
export const periodText = (from: string, to: string) => (from === to ? fullDay(from) : `${fullDay(from)} to ${fullDay(to)}`);
