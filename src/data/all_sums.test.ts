import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('../config/firestore', () => ({ db: {} }));

import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import { convertCosts } from './convert';
import { shiftDay, today } from './format';
import { advanceLeft, owedByMe, sum, UserError, wagesDue, type Entry, type Person, type Pickup, type Truck } from './model';
import type { TruckDraft } from './postings';
import { balancesPrint, businessPrint, ledgerReport, partnerPrint, stockInPrint, type PrintReport } from './print';
import { toEntry, toLedger, toLot, toPerson, toTruck, toWarehouse } from './read';
import { createRepo } from './repo';
import { stockCost } from './stock_cost';
import { paidOf, partnerRows, truckMoney, waitingFor } from './truck_money';

/*
 * Months of made-up work, saved through the real code. Beside it a plain notebook is kept: who owes whom, the cash, the kilos and what they
 * cost, each added up in the simplest way. Every page's figures and every paper must say what the notebook says.
 */
const B = 'businesses/b1';
const raw = (path: string) => ({ ...readFake(path), id: path.split('/').at(-1)! });
const docs = (name: string, depth = 4) => pathsFake(`${B}/${name}/`).filter((p) => p.split('/').length === depth).map(raw);
const people = () => {
  const all = [...docs('workshops').map((d) => toPerson(d, true)), ...docs('people').map((d) => toPerson(d))].map((p) => ({ ...p, city: p.cityId }));
  const list = trucks();
  const waiting = waitingFor(all.filter((p) => p.type === 'Partner'), list, paidOf(list, (id) => all.find((p) => p.id === id)!.balance));
  return all.map((p) => ({ ...p, waiting: waiting.get(p.id) ?? 0 }));
};
const trucks = () => docs('trucks').map(toTruck).reverse();
const entries = () => docs('entries').map(toEntry);
const warehouses = () => docs('warehouses').map(toWarehouse);
const repo = () => createRepo({ bid: 'b1', businessName: 'Collecting', me: { uid: 'u1', name: 'Rehan' }, kgPerMunn: 40, insideRate: 550, people: people(), warehouses: warehouses() });
const names = () => new Map(people().map((p) => [p.id, p]));

/** The number in "Rs 1,200", "−Rs 1,200" or "12.5 munn"; 0 for an empty cell. */
const read = (text = '') => { const n = Number(text.replace(/[^\d.]/g, '')); return text.includes('−') ? -n : n; };
const column = (r: PrintReport, i: number) => sum(r.rows, (row) => read(row[i]!.text));
const figure = (r: PrintReport, label: string) => read(r.figures.find((f) => f.label === label)?.value);

let seed = 1;
const any = (from: number, to: number) => { seed = (seed * 16807) % 2147483647; return from + (seed % (to - from + 1)); };
const one = <T>(list: T[]) => list[any(0, list.length - 1)]!;

/** What one entry did, as anyone would write it down. `net` is what it adds to "they owe me" for each person. */
interface Note { id: string; net: Record<string, number>; cash: number; bank: number; kg: Record<string, number>; cost: Record<string, number>; expense: number; wages: number; day: string }
let notes: Note[] = [];
const total = (of: (n: Note) => number) => sum(notes, of);
const note = (id: string, day: string, more: Partial<Note>) => { notes.push({ id, day, net: {}, cash: 0, bank: 0, kg: {}, cost: {}, expense: 0, wages: 0, ...more }); };
const lastId = () => docs('entries').at(-1)!.id;
/** So many percent of a profit; a loss is not shared. */
const cut = (x: number, percent: number) => Math.max(0, Math.floor((x * percent) / 100));
const bill = (kg: number, rate: number) => Math.round((kg / 40) * rate);

const workshops = ['ali', 'rana', 'noor'];
const buyers = ['madina', 'ghazi'];
const labour = ['imran', 'bilal', 'sajid'];
const past = () => shiftDay(today(), -any(0, 70));

const someBuys = (shared: boolean): Pickup[] => {
  const partnerShare = one([50, 40, 33, 100]);
  const list: Pickup[] = workshops.slice(any(0, 2)).map((workshopId) => ({ workshopId, kg: any(40, 90000) / 10, rate: any(300, 450), photos: [], ...(shared && workshopId !== 'noor' && { partnerId: 'usman', partnerShare }) }));
  const first = list[0]!;
  const how = any(0, 4);
  if (how === 0) first.paidCash = true;
  if (how === 1) first.paidPart = any(1, Math.max(1, bill(first.kg, first.rate) - 1));
  if (any(0, 3) === 0) list.push({ workshopId: '', kg: any(10, 4000), rate: any(300, 450), photos: [], seller: one(['Akram', '']), paidCash: true });
  return list;
};
/** What was bought: on whose account, and what was paid on the spot. */
const buysOf = (list: Pickup[]) => {
  const net: Record<string, number> = {};
  let paid = 0;
  for (const p of list) {
    const amount = bill(p.kg, p.rate);
    const now = p.paidCash ? amount : p.paidPart ?? 0;
    paid += now;
    if (p.workshopId) net[p.workshopId] = (net[p.workshopId] ?? 0) - (amount - now);
  }
  return { net, paid, bills: sum(list, (p) => bill(p.kg, p.rate)), kg: sum(list, (p) => p.kg) };
};

const does: Record<string, () => Promise<void>> = {
  async stockIn() {
    const day = past();
    const [pickups, who, rickshaw, to] = [someBuys(any(0, 1) > 0), labour.slice(any(0, 3)), any(0, 3000), one(['w1', 'w2'])];
    await repo().saveStockIn({ warehouseId: to, day, labourerIds: who, pickups, costs: rickshaw ? [{ label: 'Rickshaw', amount: rickshaw }] : [], slipPhotos: [], note: '' });
    const { net, paid, bills, kg } = buysOf(pickups);
    const wage = who.length ? Math.round((kg / who.length / 40) * 20) : 0;
    for (const id of who) net[id] = -wage;
    // Whoever shares the workshops gets nothing yet: that comes when it is sold.
    note(lastId(), day, { net, cash: -paid - rickshaw, kg: { [to]: kg }, cost: { [to]: bills + rickshaw + wage * who.length }, wages: wage * who.length });
  },
  async truck() {
    const from = warehouses().find((w) => w.stockKg > 800);
    if (!from) return;
    await sell({ warehouseId: from.id, kg: Math.floor(any(200, 700)), pickups: [], collectCost: 0, insideRate: 0, supplyPartnerId: null, supplyShare: 50 });
  },
  async straight() {
    const pickups = someBuys(any(0, 2) > 0);
    await sell({ warehouseId: '', kg: sum(pickups, (p) => p.kg), pickups, collectCost: any(0, 5000), insideRate: any(400, 600), supplyPartnerId: any(0, 1) ? 'kamran' : null, supplyShare: any(1, 100) });
  },
  async changeTruck() {
    const old = one(trucks().filter((t) => !t.cancelled));
    if (!old) return;
    await sell({ ...old, pickups: old.pickups.map((p) => ({ ...p, kg: p.kg / 2, paidPart: undefined })), kg: old.kg / 2 }, old.id);
  },
  async payment() {
    const [id, moneyIn, bank, amount, day] = [one([...workshops, ...buyers, ...labour, 'karim', 'usman', 'kamran']), any(0, 1) === 0, any(0, 2) === 0, any(1, 60000), past()];
    const isAdvance = !moneyIn && (workshops.includes(id) || labour.includes(id)) && any(0, 1) === 0;
    await repo().savePayment({ personId: id, moneyIn, amount, method: bank ? 'Bank' : 'Cash', isAdvance, photos: [], day });
    const moved = moneyIn ? amount : -amount;
    note(lastId(), day, { net: { [id]: -moved }, [bank ? 'bank' : 'cash']: moved });
  },
  async wages() {
    const p = one(people().filter((x) => x.type === 'Labourer'));
    const [cut, cash] = [Math.min(advanceLeft(p), any(0, 500)), any(1, 900)];
    await repo().payWages(p.id, cut, cash);
    note(lastId(), today(), { net: { [p.id]: cash }, cash: -cash });
  },
  async expense() {
    const [now, amount, day, to] = [any(0, 1) === 0, any(1, 9000), past(), one([...workshops, ...labour, 'karim'])];
    await repo().saveExpense({ typeId: 'tea', amount, warehouseId: one(['w1', null]), truckId: null, paidNow: now, photos: [], day }, 'Tea', now ? '' : to);
    note(lastId(), day, { net: now ? {} : { [to]: -amount }, cash: now ? -amount : 0, expense: amount });
  },
  async move() {
    const from = warehouses().find((w) => w.stockKg > 500);
    if (!from) return;
    const [to, cost, kg] = [from.id === 'w1' ? 'w2' : 'w1', any(0, 2000), any(10, 400)];
    await repo().moveStock(from.id, to, kg, '', cost, []);
    const worth = -(docs('entries').at(-1) as unknown as { effects: { cost: Record<string, number> } }).effects.cost[from.id]!;
    note(lastId(), today(), { cash: -cost, kg: { [from.id]: -kg, [to]: kg }, cost: { [from.id]: -worth, [to]: worth + cost } });
  },
  /** To the owner's other business: sold here, bought there. */
  async sellOwn() {
    const from = warehouses().find((w) => w.stockKg > 300);
    if (!from) return;
    const [kg, rate, day, paidNow] = [any(500, 3000) / 10, any(450, 700), past(), any(0, 1) === 0];
    const { truck } = await repo().sellStock({ warehouseId: from.id, day, kg, rate, paidNow, toBusinessId: 'b2', toBusinessName: 'Trading', toWarehouseId: 'x1' });
    const amount = bill(kg, rate);
    note(truck.id, day, { net: { [own]: paidNow ? 0 : amount, ...sharedOf(truck, amount) }, cash: paidNow ? amount : 0, kg: { [from.id]: -kg }, cost: { [from.id]: -truckMoney(truck).sawdust } });
  },
  async payOwn() {
    if (!readFake(`${B}/people/${own}`)) return;
    const [moneyIn, bank, amount, day] = [any(0, 3) > 0, any(0, 2) === 0, any(1, 9000), past()];
    await repo().savePayment({ personId: own, moneyIn, amount, method: bank ? 'Bank' : 'Cash', isAdvance: false, photos: [], day });
    const moved = moneyIn ? amount : -amount;
    note(lastId(), day, { net: { [own]: -moved }, [bank ? 'bank' : 'cash']: moved });
  },
  async cancel() {
    const e = one(entries().filter((x) => x.status !== 'Cancelled'));
    if (!e) return;
    await repo().cancelEntry(e, 'Wrong amount');
    notes = notes.filter((n) => n.id !== e.id && n.id !== e.refId);
  },
};

const own = 'biz-b2';
/** What the partner gets of sawdust out of the warehouse: his percentage of what his kilos brought, less what they cost. */
const sharedOf = (t: Truck, brought: number): Record<string, number> => {
  expect(sum(t.parts, (p) => p.kg)).toBeCloseTo(t.parts.length ? t.kg : 0, 6);
  const { stockSides } = truckMoney(t);
  // By weight, to the rupee.
  for (const s of stockSides) expect(Math.abs(s.taking - (brought * s.part.kg) / t.kg)).toBeLessThanOrEqual(stockSides.length);
  const his = stockSides.filter((s) => s.part.partnerId);
  return his.length ? { usman: -sum(his, (s) => cut(s.taking - s.part.cost, s.part.percent)) } : {};
};

async function sell(part: Pick<TruckDraft, 'warehouseId' | 'kg' | 'pickups' | 'collectCost' | 'insideRate' | 'supplyPartnerId' | 'supplyShare'>, id?: string) {
  const straight = part.pickups.length > 0;
  const to = straight || any(0, 1) ? [one(buyers)] : buyers;
  const drops = to.map((buyerId) => ({ buyerId, kg: part.kg / to.length, rate: any(450, 900), receivedKg: null, paid: any(0, 2) ? 0 : any(1, 90_000), less: any(0, 3) ? 0 : any(1, 300) }));
  const [loading, rent, rentBy, toll, day] = [straight ? 0 : any(0, 3000), any(0, 9000), one(['Me', 'Buyer', 'Shared'] as const), any(0, 600), past()];
  const { warehouseId, kg, pickups, collectCost, insideRate, supplyPartnerId, supplyShare } = part;
  const { truck } = await repo().sendTruck({ id, warehouseId, kg, pickups, collectCost, insideRate, supplyPartnerId, supplyShare, number: `T-${any(1, 99)}`, driver: '', ownerId: null, drops, loadingLabour: loading, rent, rentBy, otherCosts: [{ label: 'Toll', amount: toll }], slipPhotos: [], day });
  notes = notes.filter((n) => n.id !== id);
  const { net, paid } = buysOf(pickups);
  let [sale, given] = [0, 0];
  // What he gives with the truck is in the cash, and only the rest is owed; never more than the bill.
  for (const d of drops) { const amount = Math.max(0, bill(d.kg, d.rate) - d.less); const now = Math.min(d.paid, amount); sale += amount; given += now; net[d.buyerId] = (net[d.buyerId] ?? 0) + amount - now; }
  const spent = loading + toll + (rentBy === 'Me' ? rent : rentBy === 'Shared' ? Math.trunc(rent / 2) : 0);
  if (straight && (supplyPartnerId || pickups.some((p) => p.partnerId))) {
    const inside = bill(kg, insideRate);
    if (supplyPartnerId) net.kamran = -cut(sale - inside - spent, supplyShare);
    // His part of the inside price and of the labour, by weight; the rounding is checked in truck_money.test.ts.
    const his = truckMoney(truck).collected.filter((c) => c.pickup.partnerId);
    if (his.length) net.usman = -cut(sum(his, (c) => c.inside - bill(c.pickup.kg, c.pickup.rate) - c.labour), his[0]!.pickup.partnerShare!);
  }
  if (!straight) Object.assign(net, sharedOf(truck, sale - spent));
  note(truck.id, day, { net, cash: given - paid - collectCost - spent, kg: straight ? {} : { [warehouseId]: -kg }, cost: straight ? {} : { [warehouseId]: -truckMoney(truck).sawdust } });
}

function check() {
  const all = entries();
  const live = all.filter((e) => e.status !== 'Cancelled');
  const everyone = people();
  const byId = names();
  const list = trucks();
  const paid = paidOf(list, (id) => byId.get(id)!.balance);

  // Who owes whom, on the page and on the ledger PDF.
  for (const p of everyone) {
    const theyOwe = total((n) => n.net[p.id] ?? 0);
    const mine = p.type === 'Workshop' || p.type === 'Buyer' ? p.balance : 0 - p.balance;
    expect([p.id, mine]).toEqual([p.id, theyOwe]);
    const lines = toLedger(p, docs(`${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}/lines`, 6).reverse());
    const paper = ledgerReport(p, lines, null, { details: true, balance: true }, null);
    // Each line goes on from the one before, and the bottom row is the sum of its column.
    let running = 0;
    for (const row of paper.rows) { running += read(row[2]!.text) - read(row[3]!.text); expect(read(row[4]!.text)).toBe(running); }
    if (paper.rows.length) { expect(running).toBe(p.balance); expect(paper.totals!.slice(2).map(read)).toEqual([column(paper, 2), column(paper, 3), p.balance]); }
    expect(read(paper.figures.at(-1)!.value)).toBe(Math.abs(p.balance));
    // The phone page says the same as the table.
    expect([read(paper.summary!.value), read(paper.cards[0]!.total![1]), sum(paper.cards[0]!.rows, (row) => read(row.amount))]).toEqual([Math.abs(p.balance), Math.abs(p.balance), p.balance]);
    if (p.type === 'Workshop') expect([p.advanceGiven, p.advanceUsed, advanceLeft(p)]).toEqual([column(paper, 2), column(paper, 3), p.balance]);
    if (p.type === 'Labourer') { expect(wagesDue(p) - advanceLeft(p)).toBe(p.balance); expect(Math.min(wagesDue(p), advanceLeft(p), p.wagesSettled, p.advanceUsed)).toBeGreaterThanOrEqual(0); }
    if (p.type === 'Partner') {
      const rows = partnerRows(p, list, paid, [...all].reverse());
      const statement = partnerPrint(p, rows, null, true, byId, null);
      expect(p.waiting).toBe(sum(rows, (r) => r.share.amount - r.ready));
      expect(figure(statement, 'Waiting for buyer')).toBe(p.waiting);
      expect(figure(statement, p.balance < p.waiting ? 'Paid extra' : 'Ready for you')).toBe(Math.abs(p.balance - p.waiting));
      expect(figure(statement, 'Your share in all')).toBe(sum(rows, (r) => r.share.amount));
      expect(statement.totals!.slice(2).map(read)).toEqual([column(statement, 2), column(statement, 3)]);
      for (const extra of statement.extras ?? []) {
        const amounts = extra.rows.map(([, value]) => read(value));
        const [, , ready] = amounts.slice(-3) as [number, number, number];
        expect(ready).toBeLessThanOrEqual(amounts.at(-2)!);
      }
    }
  }

  // Cash, and the money of the day book and the business PDF.
  expect(readFake(B)!.cash).toBe(total((n) => n.cash));
  expect(sum(docs('days'), (d) => Number((d as { moneyIn?: number }).moneyIn ?? 0) - Number((d as { moneyOut?: number }).moneyOut ?? 0))).toBe(total((n) => n.cash));
  const from = shiftDay(today(), -40);
  for (const start of ['2000-01-01', from]) {
    const report = businessPrint(start, today(), all.filter((e) => e.day >= start), warehouses(), [], true, null, null);
    const mine = notes.filter((n) => n.day >= start);
    expect(figure(report, 'Net money')).toBe(sum(mine, (n) => n.cash + n.bank));
    expect(report.totals!.slice(2).map(read)).toEqual([column(report, 2), column(report, 3)]);
    expect(sum(report.cards[0]!.rows, (row) => read(row.amount))).toBe(figure(report, 'Net money'));
    expect([figure(report, 'Money in'), -figure(report, 'Money out')]).toEqual([column(report, 2), column(report, 3)]);
  }

  // Whose sawdust it is: all that was bought at shared workshops was sold or is still there, with what it cost.
  const lots = docs('lots').map(toLot);
  const shared = lots.filter((lot) => lot.partnerId);
  const out = list.filter((t) => !t.cancelled).flatMap((t) => t.parts).filter((p) => p.partnerId);
  const bought = live.filter((e) => e.kind === 'StockIn' && !e.refId);
  expect(sum(shared, (lot) => lot.kg) + sum(out, (p) => p.kg)).toBeCloseTo(sum(bought.flatMap((e) => e.pickups).filter((p) => p.partnerId), (p) => p.kg), 3);
  const hisCost = sum(bought, (e) => { const his = e.pickups.filter((p) => p.partnerId); return sum(his, (p) => bill(p.kg, p.rate)) + ((sum(his, (p) => p.kg) / e.weightKg) * (sum(e.costs, (c) => c.amount) + sum(Object.values(e.wages), (w) => w))); });
  const onTheWay = sum(live.filter((e) => e.kind === 'Move'), (e) => -e.amount);
  const kept = sum(shared, (lot) => lot.cost) + sum(out, (p) => p.cost);
  expect(kept).toBeGreaterThan(hisCost - 5 * bought.length - 1);
  expect(kept).toBeLessThan(hisCost + onTheWay + 5 * bought.length + 1);

  // The other business says the same about what is between them.
  const there = readFake(`businesses/b2/people/biz-b1`);
  const sales = list.filter((t) => t.soldTo && !t.cancelled);
  if (there) {
    expect(there.balance).toBe(byId.get(own)!.balance);
    expect(readFake('businesses/b2/warehouses/x1')!.stockKg).toBeCloseTo(sum(sales, (t) => t.kg), 4);
    expect(readFake('businesses/b2')!.cash).toBe(0 - total((n) => (n.net[own] !== undefined ? n.cash : 0)));
  }

  // Kilos, and what they cost.
  for (const w of warehouses()) {
    expect(w.stockKg).toBeCloseTo(total((n) => n.kg[w.id] ?? 0), 4);
  }

  // Profit: the counters the phone app reads, all trucks and entries added up, and the notebook.
  const months = docs('months') as { id: string; profit?: number; sales?: number; shares?: number; wages?: number; expenses?: number; bought?: number }[];
  const went = list.filter((x) => !x.cancelled && all.some((e) => e.kind === 'Truck' && e.refId === x.id && e.status !== 'Cancelled')).map(truckMoney);
  const ofKind = (kind: Entry['kind']) => all.filter((e) => e.kind === kind && e.status !== 'Cancelled');
  const all3 = {
    sales: sum(went, (m) => m.sale), sawdust: sum(went, (m) => m.sawdust), truckCosts: sum(went, (m) => m.costs), shared: sum(went, (m) => m.shared),
    expenses: sum(ofKind('Expense'), (e) => -e.amount), wages: sum(ofKind('StockIn'), (e) => sum(Object.values(e.wages), (wage) => wage)), bought: sum(ofKind('StockIn'), (e) => stockCost(e).sawdust),
    profit: sum(went, (m) => m.profit) - sum(ofKind('Expense'), (e) => -e.amount),
  };
  const added = (key: 'profit' | 'sales' | 'shares' | 'wages' | 'expenses' | 'bought') => sum(months, (m) => m[key] ?? 0);
  expect({ profit: added('profit'), sales: added('sales'), shares: added('shares'), wages: added('wages'), expenses: added('expenses'), bought: added('bought') })
    .toEqual({ profit: all3.profit, sales: all3.sales, shares: all3.shared, wages: all3.wages, expenses: all3.expenses, bought: all3.bought });
  expect([all3.wages, all3.expenses]).toEqual([total((n) => n.wages), total((n) => n.expense)]);
  expect(all3.profit).toBe(all3.sales - all3.sawdust - all3.truckCosts - all3.shared - all3.expenses);

  // The PDF of each stock in.
  const ins = live.filter((e) => e.kind === 'StockIn');
  for (const e of ins) {
    const paper = stockInPrint(e, 'Lahore', byId, { rates: true, labourers: true, expenses: true }, null);
    expect(read(paper.extras![0]!.total![1])).toBe(column(paper, 3) + sum(paper.extras![0]!.rows, ([, value]) => (value === 'No wage' ? 0 : read(value))));
  }

  // Balances on paper: each column is the sum of its rows.
  const lists = { toTake: everyone.filter((p) => p.type === 'Buyer' && p.balance > 0), toGive: everyone.filter((p) => owedByMe(p) > 0), advances: everyone.filter((p) => ['Workshop', 'Labourer'].includes(p.type) && advanceLeft(p) > 0) };
  const balances = balancesPrint(lists, null);
  expect(balances.totals!.slice(1).map(read)).toEqual([1, 2, 3].map((i) => column(balances, i)));
  // With what waits for the buyers and what others owe, it is all that people owe or are owed.
  const [take, give, advance] = balances.totals!.slice(1).map(read) as [number, number, number];
  const others = sum(everyone.filter((p) => !['Buyer', 'Workshop', 'Labourer'].includes(p.type)), (p) => Math.max(0, p.waiting - p.balance));
  const hisDue = sum(everyone.filter((p) => p.type === 'Labourer'), (p) => wagesDue(p) - owedByMe(p));
  expect(take + advance + others - give - sum(everyone, (p) => p.waiting) - hisDue).toBe(total((n) => sum(Object.values(n.net), (x) => x)));
}

beforeEach(() => {
  resetFake();
  notes = [];
  seedFake(B, { name: 'Yard', cash: 0, entryCount: 0, photoCount: 0 });
  const add = (kind: string, id: string, more: Partial<Person> | Record<string, unknown>) => seedFake(`${B}/${kind}/${id}`, { name: id, cityId: 'lhr', balance: 0, ...more });
  workshops.forEach((id) => add('workshops', id, { rate: 'Rs 400 per munn' }));
  buyers.forEach((id) => add('people', id, { type: 'Buyer' }));
  labour.forEach((id) => add('people', id, { type: 'Labourer', rate: 'Rs 20 per munn' }));
  add('people', 'karim', { type: 'TruckOwner' });
  add('people', 'usman', { type: 'Partner', partnerRole: 'Collect' });
  add('people', 'kamran', { type: 'Partner', partnerRole: 'Supply' });
  ['w1', 'w2'].forEach((id) => add('warehouses', id, { stockKg: 0, avgCostPerMunn: 0, fullCost: true }));
  seedFake('businesses/b2', { name: 'Trading', cash: 0, entryCount: 0, photoCount: 0 });
  seedFake('businesses/b2/staff/u1', { role: 'Owner' });
  seedFake('businesses/b2/warehouses/x1', { name: 'Shop', cityId: 'lhr', stockKg: 0, avgCostPerMunn: 0, fullCost: true });
});

const run = async (steps: number, kinds = Object.keys(does)) => {
  for (let i = 0; i < steps; i++) {
    const kind = one(kinds);
    try { await does[kind]!(); } catch (error) { if (!(error instanceof UserError)) throw new Error(`${kind} at step ${i}`, { cause: error }); }
  }
};

describe('every sum, against a plain notebook', () => {
  it.each([11, 22, 33, 44, 55, 66])('months of work, some of it changed and cancelled (%i)', async (start) => {
    seed = start;
    for (let i = 0; i < 6; i++) { await run(25); check(); }
    // Everything cancelled: nobody owes anything and nothing is left.
    for (let e: Entry | undefined; (e = entries().find((x) => x.status !== 'Cancelled')); ) await repo().cancelEntry(e, 'Test');
    notes = [];
    check();
    expect(people().every((p) => [p.balance, p.advanceGiven, p.advanceUsed, p.wagesEarned, p.wagesSettled, p.sold, p.received].every((x) => x === 0))).toBe(true);
    expect(docs('lots').every((lot) => Math.abs(Number((lot as { kg?: number }).kg)) < 0.001 && (lot as { cost?: number }).cost === 0)).toBe(true);
    expect(docs('months').every((m) => (m as { profit?: number }).profit === 0 || (m as { profit?: number }).profit === undefined)).toBe(true);
  }, 60_000);

  it.each([7, 8, 9])('what the sawdust cost is all in the stock or in a truck (%i)', async (start) => {
    seed = start;
    await run(120, ['stockIn', 'stockIn', 'truck', 'move', 'changeTruck', 'sellOwn']);
    for (const w of warehouses()) {
      const cost = total((n) => n.cost[w.id] ?? 0);
      const kg = total((n) => Math.abs(n.kg[w.id] ?? 0));
      // A truck takes whole rupees per munn, so at most half a rupee for each munn that passed.
      expect(Math.abs((w.stockKg / 40) * w.avgCostPerMunn - cost)).toBeLessThan(kg / 40 / 2 + 50);
    }
  }, 60_000);

  it('a stock in that is cancelled takes its cost back, and old records get theirs once', async () => {
    const save = (kg: number, rate: number, rickshaw: number) => repo().saveStockIn({ warehouseId: 'w1', day: today(), labourerIds: ['imran'], costs: [{ label: 'Rickshaw', amount: rickshaw }], slipPhotos: [], note: '', pickups: [{ workshopId: 'ali', kg, rate, photos: [] }] });
    await save(4000, 400, 1000);
    // 100 munn at 400, his wage of 20 a munn, and 1,000 for the rickshaw.
    expect(warehouses()[0]!.avgCostPerMunn).toBe(430);
    await save(4000, 4000, 0);
    expect(warehouses()[0]!.avgCostPerMunn).toBe(2225);
    await repo().cancelEntry(entries().at(-1)!, 'Wrong amount');
    expect(warehouses()[0]!.avgCostPerMunn).toBe(430);
    // As it was saved before: only the sawdust.
    seedFake(`${B}/warehouses/w1`, { ...readFake(`${B}/warehouses/w1`), avgCostPerMunn: 400, fullCost: false });
    await convertCosts('b1');
    expect(warehouses()[0]).toMatchObject({ avgCostPerMunn: 430, fullCost: true });
  });
});
