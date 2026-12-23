import { dayMonth, dayTitle, int, munn, rs, rsMinus, shiftDay } from './format';
import { isDirect, pickupBill, sourceKey, sourceName, sum, truckMoney, type Entry, type LedgerLine, type Person, type Truck } from './model';

/** Quick day ranges, the same everywhere. */
export type Period = 'All' | 'This month' | 'Last month' | '3 months' | 'Pick dates';
export function monthRange(back: number, todayIs: string): [string, string] {
  const [year, month] = todayIs.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10);
  const next = new Date(Date.UTC(year, month - back, 1)).toISOString().slice(0, 10);
  return [first, back === 0 ? todayIs : shiftDay(next, -1)];
}
export function periodRange(period: Period, todayIs: string, from: string, to: string): [string, string] | null {
  switch (period) {
    case 'All': return null;
    case 'This month': return monthRange(0, todayIs);
    case 'Last month': return monthRange(1, todayIs);
    case '3 months': return [monthRange(2, todayIs)[0], todayIs];
    case 'Pick dates': return from <= to ? [from, to] : [to, from];
  }
}

const live = (list: Entry[]) => list.filter((e) => e.status !== 'Cancelled');
export const moneyIn = (list: Entry[]) => sum(list, (e) => Math.max(0, e.amount));
export const moneyOut = (list: Entry[]) => sum(list, (e) => Math.max(0, -e.amount));

const grouped = <T>(list: T[], key: (item: T) => string, value: (item: T) => number) => {
  const out = new Map<string, number>();
  for (const item of list) out.set(key(item), (out.get(key(item)) ?? 0) + value(item));
  return [...out].sort((a, b) => b[1] - a[1]);
};

/** Profit of some days, for all or one warehouse. Same sums as the app's month counters: truck profits minus expenses. */
export function profitReport(all: Entry[], allTrucks: Truck[], people: Map<string, Person>, warehouseId: string, typeNames: Map<string, string>, wageOf: (labourerId: string, kg: number) => number) {
  const entries = live(all).filter((e) => !warehouseId || e.warehouseId === warehouseId);
  const cancelled = new Set(all.filter((e) => e.kind === 'Truck' && e.status === 'Cancelled').map((e) => e.refId));
  const trucks = allTrucks.filter((t) => !cancelled.has(t.id) && (!warehouseId || t.warehouseId === warehouseId)).map((t) => ({ ...t, ...truckMoney(t) }));
  const stockIns = entries.filter((e) => e.kind === 'StockIn');
  const spent = entries.filter((e) => e.kind === 'Expense');
  const pickups = stockIns.flatMap((e) => e.pickups);
  const cityOf = (id: string) => people.get(id)?.cityId || '';
  const cityNamed = new Map([...people.values()].map((p) => [p.cityId, p.city]));
  const weekOf = (day: string) => Math.min(3, Math.floor((Number(day.slice(8)) - 1) / 7));
  const expenses = -sum(spent, (e) => e.amount);
  const sales = sum(trucks, (t) => t.sale);
  const cityBills = new Map(grouped(pickups, (p) => cityOf(p.workshopId), pickupBill));
  return {
    trucks, sales, soldKg: sum(trucks, (t) => t.kg), sawdust: sum(trucks, (t) => t.sawdust), truckCosts: sum(trucks, (t) => t.costs), expenses,
    profit: sum(trucks, (t) => t.profit) - expenses, boughtKg: sum(pickups, (p) => p.kg), bought: sum(pickups, pickupBill),
    wages: sum(stockIns, (e) => sum(e.labourerIds, (id) => wageOf(id, e.weightKg / e.labourerIds.length))),
    labourers: new Set(stockIns.flatMap((e) => e.labourerIds)).size,
    weekly: [0, 1, 2, 3].map((week) => sum(trucks.filter((t) => weekOf(t.day) === week), (t) => t.profit)),
    byCity: grouped(pickups, (p) => cityOf(p.workshopId), (p) => p.kg).map(([id, kg]) => ({ city: (id && cityNamed.get(id)) || 'Other', kg, bill: cityBills.get(id) ?? 0 })),
    byWorkshop: grouped(pickups, sourceKey, (p) => p.kg).map(([id, kg]) => {
      const mine = pickups.filter((p) => sourceKey(p) === id);
      return { id, name: sourceName(mine[0]!, people), kg, bill: sum(mine, pickupBill) };
    }),
    byBuyer: grouped(trucks.flatMap((t) => t.drops), (d) => people.get(d.buyerId)?.name ?? 'Buyer', pickupBill),
    byType: grouped(spent, (e) => typeNames.get(e.typeId ?? '') ?? (e.title.split(' · ')[0] || 'Other'), (e) => -e.amount),
  };
}

// ---- Stock report -------------------------------------------------------------------------------

export interface Collected { id: string; name: string; kg: number }
export interface WorkshopStock { id: string; name: string; kg: number; bill: number; rate: number; advanceLeftAfter: number | null; collectors: Collected[]; /** A cash purchase, not a workshop. */ direct: boolean }
export interface StockReport { from: string; to: string; kg: number; bill: number; workshops: WorkshopStock[]; labourers: Collected[] }
export interface StockShareOptions { money: boolean; advance: boolean; who: boolean }

/** Labourers of one stock in collect together, so each pick-up is split equally. `only` limits it to their shares. */
export function stockReport(from: string, to: string, all: Entry[], people: Map<string, Person>, ledgers: Map<string, LedgerLine[]>, only: string[]): StockReport {
  const kgBy = new Map<string, Map<string, number>>();
  const billBy = new Map<string, number>();
  const sources = new Map<string, { name: string; direct: boolean }>();
  for (const entry of live(all).filter((e) => e.kind === 'StockIn' && e.day >= from && e.day <= to)) {
    const ids = entry.labourerIds.length ? [...new Set(entry.labourerIds)] : [''];
    const chosen = ids.filter((id) => !only.length || only.includes(id));
    for (const p of chosen.length ? entry.pickups : []) {
      const source = sourceKey(p);
      const mine = kgBy.get(source) ?? new Map<string, number>();
      for (const id of chosen) mine.set(id, (mine.get(id) ?? 0) + p.kg / ids.length);
      kgBy.set(source, mine);
      billBy.set(source, (billBy.get(source) ?? 0) + (pickupBill(p) * chosen.length) / ids.length);
      sources.set(source, { name: sourceName(p, people), direct: isDirect(p) });
    }
  }
  const nameOf = (id: string) => (id ? people.get(id)?.name ?? 'Labourer' : 'Not recorded');
  const byKg = (a: { kg: number; name: string }, b: { kg: number; name: string }) => b.kg - a.kg || a.name.localeCompare(b.name);
  const workshops = [...kgBy].map(([id, mine]): WorkshopStock => {
    const kg = sum([...mine.values()], (v) => v);
    const bill = Math.round(billBy.get(id) ?? 0);
    const last = ledgers.get(id)?.find((l) => !l.cancelled && l.title.startsWith('Stock in') && l.day >= from && l.day <= to);
    return { id, ...sources.get(id)!, kg, bill, rate: kg > 0 ? Math.round(bill / (kg / 40)) : 0, advanceLeftAfter: last?.balanceAfter ?? null,
      collectors: [...mine].map(([l, v]) => ({ id: l, name: nameOf(l), kg: v })).sort((a, b) => a.name.localeCompare(b.name)) };
  }).sort(byKg);
  const labourers = grouped([...kgBy.values()].flatMap((mine) => [...mine]), ([id]) => id, ([, v]) => v).map(([id, kg]) => ({ id, name: nameOf(id), kg })).sort(byKg);
  return { from, to, kg: sum(workshops, (w) => w.kg), bill: sum(workshops, (w) => w.bill), workshops, labourers };
}

/** How many of each a stock report has: "2 workshops", "1 cash seller". */
export const sellerCounts = (r: StockReport) => {
  const cash = r.workshops.filter((w) => w.direct).length;
  const shops = r.workshops.length - cash;
  return [...(shops || !cash ? [[shops, shops === 1 ? 'workshop' : 'workshops'] as const] : []), ...(cash ? [[cash, cash === 1 ? 'cash seller' : 'cash sellers'] as const] : [])];
};

export const rangeTitle = (from: string, to: string) => (from === to ? dayTitle(from) : `${dayMonth(from)} to ${dayMonth(to)} ${to.slice(0, 4)}`);

export function stockReportText(r: StockReport, o: StockShareOptions) {
  const lines = [`Stock report ${rangeTitle(r.from, r.to)}`];
  if (!r.workshops.length) return [...lines, '', 'No stock collected.'].join('\n');
  lines.push(`Collected: ${munn(r.kg)} munn${o.money ? ` · ${rs(r.bill)}` : ''}`);
  for (const w of r.workshops) {
    lines.push('', `${w.name} · ${munn(w.kg)} munn${o.money ? ` · ${rs(w.bill)} · ${rs(w.rate)} per munn` : ''}`);
    if (o.who) lines.push(w.collectors.map((c) => `${c.name} ${munn(c.kg)}`).join(', ') + ' munn');
    if (o.advance && w.advanceLeftAfter !== null) lines.push(`Advance left after: ${rsMinus(w.advanceLeftAfter)}`);
  }
  if (o.who) lines.push('', 'By labourer', ...r.labourers.map((l) => `${l.name} · ${munn(l.kg)} munn`));
  return lines.join('\n');
}

// ---- Day book -----------------------------------------------------------------------------------

/** The WhatsApp text of a day, or of several. Without `money` there is not a single rupee amount in it. */
export function dayBookText(day: string, all: Entry[], money: boolean, to = day) {
  const entries = live(all);
  const stock = entries.filter((e) => ['StockIn', 'Truck', 'Move'].includes(e.kind));
  const others = money ? entries.filter((e) => ['MoneyIn', 'MoneyOut', 'Advance', 'Wages', 'Expense'].includes(e.kind)) : [];
  const lines = [`Day book ${rangeTitle(day, to)}`];
  if (!stock.length && !others.length) return [...lines, '', money ? 'No entries.' : 'No stock in or truck entries.'].join('\n');
  const kg = sum(stock.filter((e) => e.kind === 'StockIn'), (e) => Math.abs(e.weightKg));
  if (kg > 0) lines.push(`Stocked in: ${munn(kg)} munn`);
  const paid = moneyOut(stock.filter((e) => e.kind === 'StockIn'));
  const received = moneyIn(stock.filter((e) => e.kind === 'Truck'));
  if (money && paid) lines.push(`Paid for stock: ${rs(paid)}`);
  if (money && received) lines.push(`Received for trucks: ${rs(received)}`);
  lines.push('');
  const head = (e: Entry) => '• ' + [to !== day && dayMonth(e.day), e.time, e.title].filter(Boolean).join(' · ');
  for (const e of stock) {
    lines.push(head(e));
    const second = [e.kind === 'StockIn' ? e.detail : e.detail.split(' · ').at(-1), money && e.amount ? rs(e.amount) : ''].filter(Boolean).join(' · ');
    if (second) lines.push('  ' + second);
  }
  if (others.length) {
    lines.push('', `Money in: ${rs(moneyIn(entries))}`, `Money out: ${rs(moneyOut(entries))}`, '');
    for (const e of others) lines.push(`${head(e)} · ${e.amount >= 0 ? '+' : '\u2212'}Rs ${int(Math.abs(e.amount))}`);
  }
  return lines.join('\n').replace(/\n+$/, '');
}
