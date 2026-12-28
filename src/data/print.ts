import { fullDay, dayMonth, dayTitle, munnExact as munn, rs, signedRs, rsMinus, today, truckName, MINUS } from './format';
import { advanceLeft, isDirect, owedByMe, pickupBill, sourceName, sum, typeLabel, type Entry, type LedgerLine, type Person, type Warehouse } from './model';
import { dropBill, stockKg, truckMoney, type PartnerRow } from './truck_money';
import { stockCost, type StockInShare } from './stock_cost';
import { moneyIn, moneyOf, moneyOut, sellerCounts, type StockReport, type StockShareOptions } from './reports';

export type PrintTone = 'good' | 'bad' | undefined;
/** One printed report, the same content as the app's PDFs. All words are already in the language of the paper. */
export interface PrintReport {
  kind: string; title: string; details: string; urdu: boolean;
  figures: { label: string; value: string; tone?: PrintTone; big?: boolean }[];
  header: string[];
  /** `sub` is the small second line of a cell. */
  rows: { text: string; sub?: string; tone?: PrintTone }[][];
  totals?: string[];
  /** Leading columns that hold words; the rest are numbers. */
  textColumns: number;
  extras?: { title: string; header: [string, string]; rows: [string, string][] }[];
  printed: string; note: string; made: string;
}
export type PrintWords = Record<string, string> | null;

const MONTHS = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];

/** Words and dates of one paper: English as typed, or Urdu from the app's own list. */
function language(words: PrintWords) {
  const t = (text: string) => words?.[text] ?? text;
  const urduDay = (day: string, year: boolean) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}${year ? ' ' + day.slice(0, 4) : ''}`;
  const date = (day: string) => (words ? urduDay(day, true) : fullDay(day));
  const short = (day: string) => (words ? urduDay(day, false) : dayMonth(day));
  const period = (from: string, to: string) => (from === to ? (words ? date(from) : dayTitle(from)) : `${from.slice(0, 4) === to.slice(0, 4) ? short(from) : date(from)} – ${date(to)}`);
  const common = {
    urdu: words !== null, printed: `${t('Printed on')} ${date(today())}`, note: t('This statement is made by the WoodYard app and needs no signature.'), made: t('Made with WoodYard'),
  };
  const count = (n: number, one: string, many: string) => `${n} ${t(n === 1 ? one : many)}`;
  return { t, short, period, common, count };
}
const join = (parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/** The words for what adds to someone's account, what comes off it, and what is left; `below` when it went past nothing. */
const ledgerWords = (type: Person['type']) => {
  if (type === 'Workshop') return { tiles: ['Advance given', 'Used in bills'], left: 'Advance left', below: 'Left to pay', columns: ['Given', 'Used', 'Left'] };
  const [plus, minus] = type === 'Buyer' ? ['Sold', 'Received'] : type === 'Labourer' ? ['Earned', 'Paid'] : ['Total bill', 'Paid'];
  return { tiles: [plus, minus], left: 'Left to pay', below: 'Advance left', columns: [plus === 'Total bill' ? 'Bill' : plus, minus, 'Balance'] };
};

export function ledgerReport(p: Person, all: LedgerLine[], range: [string, string] | null, options: { details: boolean; balance: boolean }, words: PrintWords): PrintReport {
  const { t, short, period, common } = language(words);
  // The ledger comes newest first; paper reads oldest first. A cancelled line is nowhere on it, as if it was never made.
  const lines = all.filter((l) => !l.cancelled && (!range || (l.day >= range[0] && l.day <= range[1]))).reverse();
  const added = sum(lines, (l) => Math.max(0, l.change));
  const reduced = sum(lines, (l) => Math.max(0, -l.change));
  const first = lines[0];
  const last = lines.at(-1);
  const closing = last?.balanceAfter ?? p.balance;
  const says = ledgerWords(p.type);
  const [plus = '', minus = '', left = ''] = says.columns;
  const span = range ?? (first && last ? [first.day, last.day] as const : null);
  return {
    ...common, kind: t('STATEMENT OF ACCOUNT'), title: p.name, details: join([t(typeLabel[p.type]), p.city, p.phone, span && period(span[0], span[1])]),
    // What was given, what was taken off it, and what is left. A figure of nothing is left out.
    figures: [
      ...(added > 0 ? [{ label: t(says.tiles[0]!), value: rs(added), tone: 'good' as const }] : []),
      ...(reduced > 0 ? [{ label: t(says.tiles[1]!), value: MINUS + rs(reduced), tone: 'bad' as const }] : []),
      { label: t(closing < 0 ? says.below : says.left), value: rs(Math.abs(closing)), tone: closing < 0 && p.type === 'Workshop' ? 'bad' : 'good', big: true },
    ],
    header: [t('Date'), t('Description'), t(plus), t(minus), ...(options.balance ? [t(left)] : [])], textColumns: 2,
    rows: lines.map((l) => [
      { text: short(l.day) }, { text: t(l.title), sub: options.details ? join([l.detail, l.paid > 0 && rs(l.paid)]) : undefined },
      { text: l.change > 0 ? rs(l.change) : '', tone: 'good' }, { text: l.change < 0 ? rs(l.change) : '', tone: 'bad' }, ...(options.balance ? [{ text: rsMinus(l.balanceAfter) }] : []),
    ]),
    totals: [t('Totals'), '', rs(added), rs(reduced), ...(options.balance ? [rsMinus(closing)] : [])],
  };
}

/** One payment, advance or stock in for the person it is about: the line itself and what is true now. */
export const receiptReport = (p: Person, lines: LedgerLine[], words: PrintWords): PrintReport =>
  ({ ...ledgerReport(p, lines, null, { details: true, balance: false }, words), kind: language(words).t('RECEIPT') });

/** All of one stock in: who it was collected from, the labourers, what else was paid, and the full cost when nothing is left out. */
export function stockInPrint(e: Entry, place: string, people: Map<string, Person>, o: StockInShare, words: PrintWords): PrintReport {
  const { t, period, common } = language(words);
  const cost = stockCost(e);
  const all = o.rates && o.labourers && o.expenses;
  const inMunn = (kg: number) => `${munn(kg)} ${t('munn')}`;
  return {
    ...common, kind: t('STOCK IN'), title: t('Stock in'), details: join([period(e.day, e.day), place]),
    figures: [
      { label: t('Munn collected'), value: inMunn(cost.kg), tone: 'good', big: true },
      ...(all ? [{ label: t('Total cost'), value: rs(cost.total), tone: 'good' as const, big: true }] : []),
      ...(o.rates ? [{ label: t('Sawdust'), value: rs(cost.sawdust) }] : []),
    ],
    header: [t('Workshop'), t('Munn'), ...(o.rates ? [t('Rate per munn'), t('Bill')] : [])], textColumns: 1,
    rows: e.pickups.map((p) => [{ text: isDirect(p) ? t(sourceName(p, people)) : sourceName(p, people) }, { text: munn(p.kg) }, ...(o.rates ? [{ text: rs(p.rate) }, { text: rs(pickupBill(p)) }] : [])]),
    totals: [t('Totals'), munn(cost.kg), ...(o.rates ? ['', rs(cost.sawdust)] : [])],
    extras: o.labourers || o.expenses ? [{
      title: t(!o.labourers || !e.labourerIds.length ? 'Expenses' : o.expenses ? 'Labourers and expenses' : 'Labourers'), header: [t('Description'), t('Amount')],
      rows: [
        ...(o.labourers ? e.labourerIds.map((id): [string, string] => [`${people.get(id)?.name ?? t('Labourer')} · ${inMunn(cost.kgEach)}`, e.wages[id] ? rs(e.wages[id]) : t('No wage')]) : []),
        ...(o.expenses ? e.costs.map((c): [string, string] => [t(c.label), rs(c.amount)]) : []),
        ...(all ? [[`${t('Total cost')} · ${rs(cost.perMunn)} ${t('per munn')}`, rs(cost.total)] as [string, string]] : []),
      ],
    }] : undefined,
  };
}

export function stockPrint(r: StockReport, o: StockShareOptions, words: PrintWords): PrintReport {
  const { t, period, common, count } = language(words);
  const advances = r.workshops.filter((w) => w.advanceLeftAfter !== null);
  // "Not recorded" stands for stock ins without labourers; it is not a person.
  const named = r.labourers.filter((l) => l.id).length;
  const who = (id: string, name: string) => t(id ? name : 'Labourer not recorded');
  const advance = sum(advances, (w) => w.advanceLeftAfter ?? 0);
  return {
    ...common, kind: t('STOCK REPORT'), title: t('Stock report'),
    details: join([period(r.from, r.to), ...sellerCounts(r).map(([n, word]) => `${n} ${t(word)}`), o.who && named > 0 && count(named, 'labourer', 'labourers')]),
    figures: [
      { label: t('Munn collected'), value: `${munn(r.kg)} ${t('munn')}`, tone: 'good', big: true },
      ...(o.money ? [{ label: t('Charged'), value: rs(r.bill), tone: 'bad' as const, big: true }] : []),
      ...(o.advance && advances.length ? [{ label: t('Advance left'), value: rsMinus(advance), tone: advance < 0 ? 'bad' as const : 'good' as const }] : []),
    ],
    header: [t(r.workshops.some((w) => w.direct) ? 'Seller' : 'Workshop'), t('Munn'), ...(o.money ? [t('Rate per munn'), t('Charged')] : []), ...(o.advance ? [t('Advance left')] : [])], textColumns: 1,
    rows: r.workshops.map((w) => [
      { text: w.direct ? t(w.name) : w.name, sub: o.who ? w.collectors.every((c) => !c.id) ? t('Labourer not recorded') : w.collectors.map((c) => `${who(c.id, c.name)} ${munn(c.kg)}`).join(', ') : undefined }, { text: munn(w.kg) },
      ...(o.money ? [{ text: rs(w.rate) }, { text: rs(w.bill), tone: 'bad' as const }] : []),
      ...(o.advance ? [{ text: w.advanceLeftAfter === null ? '—' : rsMinus(w.advanceLeftAfter), tone: (w.advanceLeftAfter ?? 0) < 0 ? 'bad' as const : 'good' as const }] : []),
    ]),
    totals: [t('Totals'), munn(r.kg), ...(o.money ? ['', rs(r.bill)] : []), ...(o.advance ? [advances.length ? rsMinus(advance) : ''] : [])],
    extras: o.who && r.labourers.length ? [{ title: t('Collected by labourer'), header: [t('Labourer'), t('Munn')], rows: r.labourers.map((l) => [who(l.id, l.name), munn(l.kg)]) }] : undefined,
  };
}

export function businessPrint(from: string, to: string, all: Entry[], warehouses: Warehouse[], ids: string[], money: boolean, stockNowKg: number | null, words: PrintWords): PrintReport {
  const { t, short, period, common, count } = language(words);
  // A cancelled entry is nowhere on paper, as if it was never made.
  const live = all.filter((e) => e.status !== 'Cancelled' && (!ids.length || !e.warehouseId || ids.includes(e.warehouseId))).sort((a, b) => a.day.localeCompare(b.day));
  const [came, went] = [moneyIn(live), moneyOut(live)];
  /** The words have the weight already. */
  const said = (e: Entry) => `${e.title} ${e.detail}`.includes(`${munn(Math.abs(e.weightKg))} munn`);
  const stock = [
    { label: t('Bought'), value: `${munn(sum(live.filter((e) => e.kind === 'StockIn'), (e) => e.weightKg))} ${t('munn')}` },
    { label: t('Sold'), value: `${munn(sum(live.filter((e) => e.kind === 'Truck'), (e) => -e.weightKg))} ${t('munn')}` },
    ...(stockNowKg === null ? [] : [{ label: t('In stock now'), value: `${munn(stockNowKg)} ${t('munn')}` }]),
  ];
  return {
    ...common, kind: t('BUSINESS REPORT'), title: t('Business report'),
    details: join([period(from, to), ids.length ? warehouses.filter((w) => ids.includes(w.id)).map((w) => w.name).join(', ') : t('All warehouses'), count(live.length, 'entry', 'entries')]),
    figures: [...(money ? [
      { label: t('Money in'), value: signedRs(came), tone: 'good' as const, big: true }, { label: t('Money out'), value: MINUS + rs(went), tone: 'bad' as const, big: true },
      { label: t('Net money'), value: signedRs(came - went), tone: came < went ? 'bad' as const : 'good' as const },
    ] : []), ...stock],
    header: [t('Date'), t('Description'), ...(money ? [t('Money in'), t('Money out')] : [])], textColumns: 2,
    rows: live.map((e) => [
      { text: short(e.day) }, { text: t(e.title), sub: join([e.detail, e.weightKg !== 0 && !said(e) && `${munn(Math.abs(e.weightKg))} ${t('munn')}`, money && moneyOf(e) !== e.amount && `${t(e.kind === 'Truck' ? 'Sale' : 'Bill')} ${rs(e.amount)}`]) },
      ...(money ? [{ text: moneyOf(e) > 0 ? rs(moneyOf(e)) : '', tone: 'good' as const }, { text: moneyOf(e) < 0 ? rs(moneyOf(e)) : '', tone: 'bad' as const }] : []),
    ]),
    totals: money ? [t('Totals'), '', rs(came), rs(went)] : undefined,
  };
}

/** Who owes whom today. A list that is null may not be seen, so it has no column. */
export function balancesPrint(lists: { toTake: Person[] | null; toGive: Person[] | null; advances: Person[] | null }, words: PrintWords): PrintReport {
  const { t, period, common, count } = language(words);
  const columns = [
    { label: 'To take', people: lists.toTake, amount: (p: Person) => p.balance, tone: 'good' as const },
    { label: 'To give', people: lists.toGive, amount: owedByMe, tone: 'bad' as const },
    { label: 'Advance out', people: lists.advances, amount: advanceLeft, tone: undefined },
  ].flatMap((column) => (column.people ? [{ ...column, people: column.people, total: sum(column.people, column.amount) }] : []));
  // Someone can be in two lists, such as a labourer with an advance and unpaid wages; they get one line.
  const people = [...new Map(columns.flatMap((column) => column.people).map((p) => [p.id, p])).values()];
  return {
    ...common, kind: t('BALANCES'), title: t('Balances'), details: join([period(today(), today()), count(people.length, 'person', 'people')]),
    figures: columns.map((column) => ({ label: t(column.label), value: rs(column.total), tone: column.tone, big: true })),
    header: [t('Name'), ...columns.map((column) => t(column.label))], textColumns: 1,
    rows: people.map((p) => [{ text: p.name, sub: join([t(typeLabel[p.type]), p.city]) }, ...columns.map((column) => ({ text: column.people.some((other) => other.id === p.id) ? rs(column.amount(p)) : '', tone: column.tone }))]),
    totals: [t('Totals'), ...columns.map((column) => rs(column.total))],
  };
}

/**
 * What a partner gets of each truck and stock in. He sees his own side only: a collecting partner what the sawdust was bought for and the
 * inside price, never what the buyer paid; a supply partner the inside price and the sale, never what it was bought for.
 */
export function partnerPrint(p: Person, all: PartnerRow[], range: [string, string] | null, details: boolean, people: Map<string, Person>, words: PrintWords): PrintReport {
  const { t, short, period, common } = language(words);
  const rows = all.filter(({ day }) => !range || (day >= range[0] && day <= range[1])).reverse();
  const inMunn = (kg: number) => `${munn(kg)} ${t('munn')}`;
  /** Kept left to right inside Urdu, so the words after it stay in their order. */
  const number = ({ truck }: PartnerRow) => (!truck ? t('Stock in') : words ? `\u2066${truckName(truck, t('Truck'))}\u2069` : truckName(truck, t('Truck')));
  const at = (word: string, rate: number) => `${t(word)} ${t('at')} ${rs(rate)}`;
  const names = (list: string[]) => [...new Set(list)].join(', ');
  const share = (list: PartnerRow[]) => sum(list, (row) => row.share.amount);
  const waiting = sum(all, (row) => row.share.amount - row.ready);
  const ready = p.balance - waiting;
  const about = ({ truck, share: s }: PartnerRow) => names(truck && !s.pickups.length ? truck.drops.map((d) => people.get(d.buyerId)?.name ?? t('Buyer')) : s.pickups.map((x) => t(sourceName(x, people))));
  const working = ({ truck, share: s, ready: part }: PartnerRow): [string, string][] => {
    const side: [string, string][] = [];
    if (truck && s.role === 'Supply') {
      const { sendCosts, pickedTaking } = truckMoney(truck);
      side.push([`${inMunn(s.kg)} · ${at('Taken', s.insideRate)}`, rs(s.inside)]);
      // With other sawdust on the same truck, only the part of the sale that is for this one.
      if (stockKg(truck) > 0) side.push([t('Sale, less truck costs'), rs(pickedTaking)]);
      else if (sendCosts > 0) side.push([t('Truck rent and costs'), rs(sendCosts)]);
      if (stockKg(truck) <= 0) for (const d of truck.drops) side.push([at('Sold', d.rate) + (d.less > 0 ? ` ${MINUS} ${rs(d.less)}` : ''), rs(dropBill(d))]);
    } else {
      for (const x of s.pickups) side.push([`${t(sourceName(x, people))} · ${inMunn(x.kg)} · ${at('Bought', x.rate)}`, rs(pickupBill(x))]);
      if (s.back > 0) side.push([t('Came back'), `${MINUS} ${rs(s.back)}`]);
      if (s.labour > 0) side.push([t('Labour, rickshaw'), rs(s.labour)]);
      // Out of the warehouse: what his sawdust was sold for, and what it had cost.
      if (!s.pickups.length) side.push([t('Sold'), rs(s.inside)], [t('Workshop and labour'), rs(s.inside - s.profit)]);
      else side.push([at('Given', s.insideRate), rs(s.inside)]);
    }
    return [...side, [t(s.profit < 0 ? 'Loss' : 'Profit'), rs(s.profit)], [`${t('Your share')}, ${s.percent}%`, rs(s.amount)], [t(truck ? 'Ready, the buyer has paid' : 'Ready'), rs(part)]];
  };
  const span = range ?? (rows.length ? [rows[0]!.day, rows.at(-1)!.day] as const : null);
  return {
    ...common, kind: t('PARTNER STATEMENT'), title: p.name, details: join([t(p.partnerRole === 'Supply' ? 'Supply partner' : 'Collecting partner'), p.phone, span && period(span[0], span[1])]),
    figures: [
      { label: t(ready < 0 ? 'Paid extra' : 'Ready for you'), value: rs(ready), tone: ready < 0 ? 'bad' : 'good', big: true }, { label: t('Waiting for buyer'), value: rs(waiting), big: true },
      { label: t('Your share in all'), value: rs(p.wagesEarned) }, { label: t('Paid to you'), value: rs(p.wagesSettled) },
    ],
    header: [t('Date'), t('Description'), t('Your share'), t('Ready')], textColumns: 2,
    rows: rows.map((row) => [{ text: short(row.day) }, { text: `${number(row)} · ${inMunn(row.share.kg)}`, sub: about(row) }, { text: rs(row.share.amount), tone: 'good' }, { text: rs(row.ready) }]),
    totals: [t('Totals'), '', rs(share(rows)), rs(sum(rows, (row) => row.ready))],
    extras: details ? [...rows].reverse().map((row) => ({ title: `${number(row)} · ${short(row.day)}`, header: [t('Description'), t('Amount')], rows: working(row) })) : undefined,
  };
}
