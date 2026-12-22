import { fullDay, munn, rs, today } from './format';
import { advanceLeft, blendAverage, KG_PER_MUNN, pickupBill, sum, truckMoney, UserError, wageFor, weOweMore } from './model';
import type { Cost, EntryKind, EntryStatus, Measure, PayMethod, Person, Pickup, RentBy, Truck, TruckDrop, Warehouse } from './model';

/** Changes to one person's running totals; every field is added. */
export type PersonDelta = Partial<Record<'balance' | 'advanceGiven' | 'advanceUsed' | 'wagesEarned' | 'wagesSettled' | 'sold' | 'received', number>>;
export interface LedgerPost { personId: string; title: string; detail: string; change: number; measure: Measure; hasSlip: boolean }

/**
 * Everything one save changes, worked out once from what was typed. Line for line the same rules as the
 * Android app's Postings.kt: both write to one database, so a change here must be made there too.
 */
export interface Posting {
  kind: EntryKind; title: string; detail: string; amount: number; weightKg: number; day: string; warehouseId: string | null;
  status: EntryStatus; photos: string[]; refId: string | null; people: Record<string, PersonDelta>; ledger: LedgerPost[];
  /** Warehouse id: kg added (negative = taken out). */
  stock: Record<string, number>;
  /** Warehouse id: its new average cost per munn, written as a value. */
  average: Record<string, number>;
  cash: number;
  /** Counters of months/{yyyy-MM}; a dot makes a nested map ("byCity.Lahore"). */
  month: Record<string, number>;
  payload: Record<string, unknown>;
}

const posting = (part: Partial<Posting> & Pick<Posting, 'kind' | 'title'>): Posting => ({
  detail: '', amount: 0, weightKg: 0, day: today(), warehouseId: null, status: 'Done', photos: [], refId: null,
  people: {}, ledger: [], stock: {}, average: {}, cash: 0, month: {}, payload: {}, ...part,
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
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const phone = last10(person.phone);
  for (const other of others) {
    if (other.id === person.id) continue;
    if (same(other.name, person.name) && same(other.city, person.city)) throw new UserError(`${other.name} in ${other.city} is already added. Open them from People.`, 'name');
    if (phone.length === 10 && last10(other.phone) === phone) throw new UserError(`This phone is already saved for ${other.name}.`, 'phone');
  }
}

export interface StockInDraft { warehouseId: string; day: string; labourerIds: string[]; pickups: Pickup[]; costs: Cost[]; slipPhotos: string[]; note: string }

export function stockIn(d: StockInDraft, people: Map<string, Person>, warehouse: Warehouse, kgPerMunn: number): Posting {
  if (!d.pickups.length) throw new UserError('Add at least one pick-up.', 'pickups');
  if (!d.labourerIds.length) throw new UserError('Choose at least one labourer', 'labourers');
  notFuture(d.day);
  const kg = sum(d.pickups, (p) => p.kg);
  const deltas: Record<string, PersonDelta> = {};
  const lines: LedgerPost[] = [];
  const workshops = [...new Set(d.pickups.map((p) => p.workshopId))];
  for (const id of workshops) {
    const mine = d.pickups.filter((p) => p.workshopId === id);
    const bill = sum(mine, pickupBill);
    addDelta(deltas, id, { balance: -bill, advanceUsed: bill });
    lines.push(line(id, `Stock in · ${munn(sum(mine, (p) => p.kg))} munn`, plural(d.labourerIds.length, 'labourer'), -bill, 'AdvanceLeft',
      d.slipPhotos.length > 0 || mine.some((p) => p.photos.length > 0)));
  }
  // Labourers of one stock in collect together, so each is paid for an equal share.
  const share = kg / d.labourerIds.length;
  let wages = 0;
  for (const id of d.labourerIds) {
    const wage = wageFor(people.get(id), share, kgPerMunn);
    wages += wage;
    addDelta(deltas, id, { balance: wage, wagesEarned: wage });
    lines.push(line(id, 'Wages · stock in', `${munn(share)} munn`, wage));
  }
  const bills = sum(d.pickups, pickupBill);
  const costs = sum(d.costs, (c) => c.amount);
  const month: Record<string, number> = { bought: bills, boughtKg: kg, wages, costs };
  for (const p of d.pickups) {
    const key = 'byCity.' + (people.get(p.workshopId)?.city ?? 'Other');
    month[key] = (month[key] ?? 0) + p.kg;
  }
  return posting({
    kind: 'StockIn', title: `Stock in · ${munn(kg)} munn`,
    detail: `${warehouse.city} · ${plural(workshops.length, 'workshop')} · ${d.labourerIds.map((id) => people.get(id)?.name ?? 'Labourer').join(', ')}`,
    amount: -(bills + costs), weightKg: kg, day: d.day, warehouseId: warehouse.id, photos: [...d.slipPhotos, ...d.pickups.flatMap((p) => p.photos)],
    people: deltas, ledger: lines, stock: { [warehouse.id]: kg },
    average: { [warehouse.id]: blendAverage(warehouse.stockKg, warehouse.avgCostPerMunn, kg, bills) }, cash: -costs, month,
    payload: { pickups: d.pickups, costs: d.costs, labourerIds: d.labourerIds, note: d.note },
  });
}

export interface TruckDraft {
  warehouseId: string; number: string; driver: string; ownerId: string | null; kg: number; drops: TruckDrop[]; loadingLabour: number;
  rent: number; rentBy: RentBy; otherCosts: Cost[]; slipPhotos: string[]; day: string;
}

export const newTruck = (id: string, d: TruckDraft, warehouse: Warehouse, time: string): Truck => ({
  id, number: d.number.trim().toUpperCase(), warehouseId: d.warehouseId, ownerId: d.ownerId, driver: d.driver.trim(), kg: d.kg, drops: d.drops,
  loadingLabour: d.loadingLabour, rent: d.rent, rentBy: d.rentBy, otherCosts: d.otherCosts, avgCostPerMunn: warehouse.avgCostPerMunn,
  step: 'OnRoad', day: d.day, time, photos: d.slipPhotos,
});

export function truck(t: Truck, people: Map<string, Person>, warehouse: Warehouse): Posting {
  notFuture(t.day);
  if (t.kg > warehouse.stockKg) throw new UserError(`Only ${munn(warehouse.stockKg)} munn in ${warehouse.name}.`, 'kg');
  const money = truckMoney(t);
  const deltas: Record<string, PersonDelta> = {};
  const month: Record<string, number> = {
    sales: money.sale, soldKg: t.kg, trucks: 1, profit: money.profit, costs: money.costs,
    [`weekly.${Math.min(3, Math.floor((Number(t.day.slice(8)) - 1) / 7))}`]: money.profit,
  };
  for (const drop of t.drops) {
    addDelta(deltas, drop.buyerId, { balance: pickupBill(drop), sold: pickupBill(drop) });
    const key = 'topBuyers.' + (people.get(drop.buyerId)?.name ?? drop.buyerId);
    month[key] = (month[key] ?? 0) + pickupBill(drop);
  }
  return posting({
    kind: 'Truck', title: `Truck ${t.number}`, detail: `${munn(t.kg)} munn to ${plural(t.drops.length, 'buyer')} · on road`,
    amount: money.sale, weightKg: -t.kg, day: t.day, warehouseId: warehouse.id, status: 'OnRoad', refId: t.id, photos: t.photos, people: deltas,
    ledger: t.drops.map((d) => line(d.buyerId, `Truck ${t.number} · ${munn(d.kg)} munn`, `Rs ${d.rate} per munn`, pickupBill(d), 'Balance', t.photos.length > 0)),
    stock: { [warehouse.id]: -t.kg }, cash: -money.costs, month,
  });
}

export interface PaymentDraft { personId: string; moneyIn: boolean; amount: number; method: PayMethod; isAdvance: boolean; photos: string[]; day: string }

export function payment(d: PaymentDraft, p: Person): Posting {
  if (d.amount <= 0) throw new UserError('Type the amount.', 'amount');
  sane(d.amount, 'amount');
  notFuture(d.day);
  const advance = d.isAdvance && !d.moneyIn;
  const change = d.moneyIn ? weOweMore(p, d.amount) : -weOweMore(p, d.amount);
  const delta: PersonDelta = { balance: change };
  if (advance) delta.advanceGiven = d.amount;
  else if (p.type === 'Buyer' && d.moneyIn) delta.received = d.amount;
  else if (p.type === 'Labourer' && !d.moneyIn) delta.wagesSettled = d.amount;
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
  if (fromAdvance > advanceLeft(p)) throw new UserError(`Only ${rs(advanceLeft(p))} advance is left.`, 'fromAdvance');
  const total = fromAdvance + cash;
  if (total <= 0 || fromAdvance < 0 || cash < 0) throw new UserError('Type the amount.', 'cash');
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
  if (d.amount <= 0) throw new UserError('Type the amount.', 'amount');
  sane(d.amount, 'amount');
  notFuture(d.day);
  if (!d.paidNow && !paidTo) throw new UserError('Choose who you will pay later.', 'paidToId');
  const owed = !d.paidNow && paidTo ? weOweMore(paidTo, d.amount) : null;
  return posting({
    kind: 'Expense', title: [typeName, paidTo?.name.split(' ')[0]].filter(Boolean).join(' · '), detail: d.paidNow ? 'cash' : 'pay later',
    amount: -d.amount, day: d.day, warehouseId: d.warehouseId, status: d.paidNow ? 'Paid' : 'Unpaid', photos: d.photos, refId: d.truckId,
    people: paidTo && owed !== null ? { [paidTo.id]: { balance: owed } } : {},
    ledger: paidTo && owed !== null ? [line(paidTo.id, typeName, 'to pay', owed)] : [], cash: d.paidNow ? -d.amount : 0,
    month: { expenses: d.amount, [`costsByType.${typeName}`]: d.amount, profit: -d.amount }, payload: { typeId: d.typeId },
  });
}

export function move(from: Warehouse, to: Warehouse, kg: number, truckNumber: string, cost: number, photos: string[]): Posting {
  if (from.id === to.id) throw new UserError('Choose two different warehouses.', 'toId');
  if (kg <= 0) throw new UserError('Type the weight.', 'weight');
  if (kg > from.stockKg) throw new UserError(`Only ${munn(from.stockKg)} munn in ${from.name}.`, 'weight');
  return posting({
    kind: 'Move', title: `Moved to ${to.city}`, detail: truckNumber ? `truck ${truckNumber}` : '', amount: cost ? -cost : 0, weightKg: -kg, warehouseId: from.id, photos,
    stock: { [from.id]: -kg, [to.id]: kg }, cash: cost ? -cost : 0, payload: { toWarehouseId: to.id },
    average: { [to.id]: blendAverage(to.stockKg, to.avgCostPerMunn, kg, (kg / KG_PER_MUNN) * from.avgCostPerMunn + cost) },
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
