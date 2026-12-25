import { fullDay, dayMonth, dayTitle, munnExact as munn, rs, signedRs, rsMinus, today, MINUS } from './format';
import { advanceLeft, owedByMe, sum, typeLabel, type Entry, type LedgerLine, type Person, type Warehouse } from './model';
import { moneyIn, moneyOut, sellerCounts, type StockReport, type StockShareOptions } from './reports';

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
  extra?: { title: string; header: [string, string]; rows: [string, string][] };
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

export function ledgerReport(p: Person, all: LedgerLine[], range: [string, string] | null, options: { details: boolean; balance: boolean }, words: PrintWords): PrintReport {
  const { t, short, period, common } = language(words);
  // The ledger comes newest first; paper reads oldest first.
  const lines = all.filter((l) => !range || (l.day >= range[0] && l.day <= range[1])).reverse();
  const live = lines.filter((l) => !l.cancelled);
  const added = sum(live, (l) => Math.max(0, l.change));
  const reduced = sum(live, (l) => Math.max(0, -l.change));
  const first = lines[0];
  const last = lines.at(-1);
  const opening = first ? first.balanceAfter - (first.cancelled ? 0 : first.change) : p.balance;
  const closing = last?.balanceAfter ?? p.balance;
  const span = range ?? (first && last ? [first.day, last.day] as const : null);
  return {
    ...common, kind: t('STATEMENT OF ACCOUNT'), title: p.name, details: join([t(typeLabel[p.type]), p.city, p.phone, span && period(span[0], span[1])]),
    figures: [
      { label: t('Opening balance'), value: rsMinus(opening) }, { label: t('Added'), value: signedRs(added), tone: 'good' },
      { label: t('Reduced'), value: MINUS + rs(reduced), tone: 'bad' }, { label: t(last?.measure === 'AdvanceLeft' ? 'Advance left' : 'Closing balance'), value: rsMinus(closing), tone: closing < 0 ? 'bad' : 'good', big: true },
    ],
    header: [t('Date'), t('Description'), t('Added'), t('Reduced'), ...(options.balance ? [t('Balance')] : [])], textColumns: 2,
    rows: lines.map((l) => [
      { text: short(l.day) }, { text: t(l.title) + (l.cancelled ? ` ${t('(cancelled)')}` : ''), sub: options.details ? join([l.detail, l.paid > 0 && rs(l.paid)]) : undefined },
      { text: l.change > 0 ? rs(l.change) : '', tone: 'good' }, { text: l.change < 0 ? rs(l.change) : '', tone: 'bad' }, ...(options.balance ? [{ text: rsMinus(l.balanceAfter) }] : []),
    ]),
    totals: [t('Totals'), '', rs(added), rs(reduced), ...(options.balance ? [rsMinus(closing)] : [])],
  };
}

/** One payment, advance or stock in for the person it is about: the balance before it, the line itself, the balance after. */
export const receiptReport = (p: Person, lines: LedgerLine[], words: PrintWords): PrintReport =>
  ({ ...ledgerReport(p, lines, null, { details: true, balance: false }, words), kind: language(words).t('RECEIPT') });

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
    extra: o.who && r.labourers.length ? { title: t('Collected by labourer'), header: [t('Labourer'), t('Munn')], rows: r.labourers.map((l) => [who(l.id, l.name), munn(l.kg)]) } : undefined,
  };
}

export function businessPrint(from: string, to: string, all: Entry[], warehouses: Warehouse[], ids: string[], money: boolean, stockNowKg: number | null, words: PrintWords): PrintReport {
  const { t, short, period, common, count } = language(words);
  const entries = all.filter((e) => !ids.length || !e.warehouseId || ids.includes(e.warehouseId)).sort((a, b) => a.day.localeCompare(b.day));
  const live = entries.filter((e) => e.status !== 'Cancelled');
  const [came, went] = [moneyIn(live), moneyOut(live)];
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
      { label: t('Net cash'), value: signedRs(came - went), tone: came < went ? 'bad' as const : 'good' as const },
    ] : []), ...stock],
    header: [t('Date'), t('Description'), ...(money ? [t('Money in'), t('Money out')] : [])], textColumns: 2,
    rows: entries.map((e) => [
      { text: short(e.day) }, { text: t(e.title) + (e.status === 'Cancelled' ? ` ${t('(cancelled)')}` : ''), sub: join([e.detail, e.weightKg !== 0 && `${munn(Math.abs(e.weightKg))} ${t('munn')}`]) },
      ...(money ? [{ text: e.amount > 0 ? rs(e.amount) : '', tone: 'good' as const }, { text: e.amount < 0 ? rs(e.amount) : '', tone: 'bad' as const }] : []),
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
