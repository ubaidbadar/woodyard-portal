import { fullDay, dayMonth, munnExact as munn, rs, signedRs, rsMinus, today, truckName, MINUS } from './format';
import { advanceLeft, cashPaid, isDirect, onAccount, owedByMe, pickupBill, sourceName, sum, typeLabel, type Entry, type LedgerLine, type Person, type Pickup, type Warehouse } from './model';
import { dropBill, stockKg, truckMoney, type PartnerRow } from './truck_money';
import { stockCost, type StockInShare } from './stock_cost';
import { moneyIn, moneyOf, moneyOut } from './reports';

export type PrintTone = 'good' | 'bad' | undefined;
interface Figure { label: string; value: string; tone?: PrintTone }
/** One line of the phone page: the `day` ("4 Dec"), what it was, and at the end the amount with a `note` under it. */
export interface PaperRow { title: string; amount: string; detail?: string; note?: string; day?: string; tone?: PrintTone }
/** Rows in one card, which ends with a green line when there is a `total`. */
export interface PaperCard { title: string; rows: PaperRow[]; total?: [name: string, value: string] }
/**
 * One printed report, the same content as the app's. All words are already in the language of the paper. The formal statement draws
 * `figures`, the table and `extras`; the phone page draws `summary` and `cards`, the same things in the shape of the app's own pages.
 */
export interface PrintReport {
  kind: string; /** The day or days it is about. */ period: string; title: string; details: string; urdu: boolean;
  figures: Figure[];
  header: string[];
  /** `sub` is the small second line of a cell. */
  rows: { text: string; sub?: string; tone?: PrintTone }[][];
  totals?: string[];
  /** Leading columns that hold words; the rest are numbers. */
  textColumns: number;
  /** A name can have a second line, after a line break. */
  extras?: { title: string; header: [string, string]; rows: [string, string][]; total?: [string, string] }[];
  /** The green card: one big figure, a `bar` from 0 to 1, and the figures it is made of. The bar shows the first of `lines`. */
  summary?: { label: string; value: string; tone?: PrintTone; bar?: number; lines: Figure[] };
  cards: PaperCard[];
  /** `page` holds {n} and {all}; `next` is what stands on top of the pages after the first. */
  note: string; made: string; page: string; next: string;
}
export type PrintWords = Record<string, string> | null;

const MONTHS = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];

export const DOT = ' · ';
export const join = (parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(DOT);
const isUrdu = (text: string) => /[\u0600-\u06FF]/.test(text);

/** Words, dates and amounts of one paper: English as typed, or Urdu from the app's own list. */
export function language(words: PrintWords) {
  const t = (text: string) => words?.[text] ?? text;
  /** Keeps "−Rs 500" and numbers in that order inside right-to-left text. */
  const ltr = (text: string) => (words && text ? `\u2066${text}\u2069` : text);
  /** What someone typed. A part without an Urdu letter is read left to right, or its numbers would change places. */
  const typed = (text: string) => text.split(DOT).map((part) => (isUrdu(part) || part.includes('\u2066') ? part : ltr(part))).join(DOT);
  const urduDay = (day: string, year: boolean) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]}${year ? ' ' + day.slice(0, 4) : ''}`;
  const date = (day: string) => (words ? urduDay(day, true) : fullDay(day));
  const short = (day: string) => (words ? urduDay(day, false) : dayMonth(day));
  const period = (from: string, to: string) => (from === to ? date(from) : `${from.slice(0, 4) === to.slice(0, 4) ? short(from) : date(from)} – ${date(to)}`);
  const common = (title: string) => ({
    urdu: words !== null, title, next: `${title}${DOT}${t('continued')}`, page: `${t('Page')} {n} ${t('of')} {all}`, made: `${t('Made with WoodYard')}${DOT}${date(today())}`,
    note: `${t('This statement is made by the WoodYard app and needs no signature.')} ${t('Printed on')} ${date(today())}`,
  });
  const count = (n: number, one: string, many: string) => `${n} ${t(n === 1 ? one : many)}`;
  return { t, ltr, typed, date, short, period, common, count, money: (amount: number) => ltr(rs(amount)), inMunn: (kg: number) => `${munn(kg)} ${t('munn')}` };
}
export type Paper = ReturnType<typeof language>;

/** "Payment taken · Cash" is two lines on the phone page. */
function twoLines(title: string, more = '') {
  const [first = '', ...rest] = title.split(DOT);
  return { title: first, detail: join([...rest, more]) };
}
/** The small tables after the main one, as cards of the phone page. */
export const cardsOf = (extras: PrintReport['extras']): PaperCard[] =>
  (extras ?? []).map((extra) => ({ title: extra.title, total: extra.total, rows: extra.rows.map(([name, amount]) => { const [title = '', detail] = name.split('\n'); return { title, detail, amount }; }) }));


interface Column { word: string; /** The sign an amount of it gets on the phone page. */ sign: string; tone?: PrintTone }
/** The words for what adds to someone's account, what comes off it, and what is left; `below` when it went past nothing. Money that is paid is green. */
function ledgerWords(type: Person['type']) {
  const column = (word: string, sign: string, tone?: PrintTone): Column => ({ word, sign, tone });
  const [tiles, plus, minus, last] = type === 'Workshop' ? [['Advance given', 'Used in bills'], column('Given', '+', 'good'), column('Used', MINUS), 'Left'] as const
    : type === 'Buyer' ? [['Sold', 'Received'], column('Sold', '+'), column('Received', MINUS, 'good'), 'Balance'] as const
      : type === 'Labourer' ? [['Earned', 'Paid'], column('Earned', '+'), column('Paid', MINUS, 'good'), 'Balance'] as const
        : [['Total bill', 'Paid'], column('Bill', '+'), column('Paid', MINUS, 'good'), 'Balance'] as const;
  const [above, below] = type === 'Workshop' ? ['Advance left', 'Left to pay'] as const : ['Left to pay', 'Advance left'] as const;
  const left = (balance: number) => (balance < 0 ? below : above);
  return { tiles, plus, minus, last, left, before: (balance: number) => `${left(balance)} before` };
}
const about = (p: Person, { t, typed }: Paper) => join([t(typeLabel[p.type]), p.city, typed(p.phone)]);
/** What a line was for. Cash given on the spot does not move the balance, so its amount is said in words. */
const said = (l: LedgerLine, { typed, money }: Paper) => join([typed(l.detail), l.paid > 0 && money(l.paid)]);

export function ledgerReport(p: Person, all: LedgerLine[], range: [string, string] | null, options: { details: boolean; balance: boolean }, words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, ltr, short, period, common } = paper;
  // The ledger comes newest first; paper reads oldest first. A cancelled line is nowhere on it, as if it was never made.
  const lines = all.filter((l) => !l.cancelled && (!range || (l.day >= range[0] && l.day <= range[1]))).reverse();
  const added = sum(lines, (l) => Math.max(0, l.change));
  const reduced = sum(lines, (l) => Math.max(0, -l.change));
  const first = lines[0];
  const last = lines.at(-1);
  const closing = last?.balanceAfter ?? p.balance;
  const before = closing - added + reduced;
  const whole = added + Math.max(0, before);
  const says = ledgerWords(p.type);
  const { plus, minus } = says;
  const [given, taken] = says.tiles;
  const span = range ?? (first && last ? [first.day, last.day] as const : null);
  const left = { label: t(says.left(closing)), value: rs(Math.abs(closing)) };
  const earlier = before !== 0 && { label: t(says.before(before)), value: rs(Math.abs(before)) };
  return {
    ...common(p.name), kind: t('ACCOUNT'), period: span ? period(span[0], span[1]) : '', details: about(p, paper),
    // What was given, what was taken off it, and what is left. A figure of nothing is left out.
    figures: [...(earlier ? [earlier] : []), ...(added > 0 ? [{ label: t(given), value: rs(added) }] : []), ...(reduced > 0 ? [{ label: t(taken), value: MINUS + rs(reduced) }] : []), left],
    header: [t('Date'), t('Description'), t(plus.word), t(minus.word), ...(options.balance ? [t(says.last)] : [])], textColumns: 2,
    rows: lines.map((l) => [
      { text: short(l.day) }, { text: t(l.title), sub: options.details ? said(l, paper) : undefined },
      { text: l.change > 0 ? rs(l.change) : '', tone: plus.tone }, { text: l.change < 0 ? rs(l.change) : '', tone: minus.tone }, ...(options.balance ? [{ text: rsMinus(l.balanceAfter) }] : []),
    ]),
    totals: [t('Totals'), '', rs(added), rs(reduced), ...(options.balance ? [rsMinus(closing)] : [])],
    summary: {
      ...left, bar: reduced > 0 && whole > 0 ? Math.min(1, reduced / whole) : undefined,
      lines: [...(reduced > 0 ? [{ label: t(taken), value: rs(reduced) }] : []), ...(added > 0 ? [{ label: t(given), value: rs(added) }] : []), ...(earlier ? [earlier] : [])],
    },
    cards: [{
      title: t('Entries'), total: [left.label, left.value],
      rows: lines.map((l) => {
        const of = l.change > 0 ? plus : minus;
        return { ...twoLines(t(l.title), options.details ? said(l, paper) : ''), day: short(l.day), amount: l.change ? ltr(of.sign + rs(l.change)) : '', tone: l.change ? of.tone : undefined, note: options.balance ? `${t(says.last)} ${ltr(rsMinus(l.balanceAfter))}` : '' };
      }),
    }],
  };
}

/** Only what gave or took money by itself: a payment or an advance. */
const isPaid = (l: LedgerLine) => /^(Advance given|Payment taken|Payment given) ·/.test(l.title);

/**
 * One payment, advance or stock in for the person it is about: what it was, and what was left before and after it. It is what is
 * true now, also when it was for an earlier day. `all` are its lines, newest first.
 */
export function receiptReport(p: Person, all: LedgerLine[], words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, ltr, money, date, common } = paper;
  const says = ledgerWords(p.type);
  const lines = [...all].reverse();
  const last = lines.at(-1);
  const after = last?.balanceAfter ?? p.balance;
  const before = after - sum(lines, (l) => l.change);
  // What is left is shown without a minus, so a line adds to it when it moves the balance further the same way.
  const way = before || after;
  const one = lines.length === 1 ? lines[0] : undefined;
  const amount = (l: LedgerLine) => rs(l.change || l.paid);
  const tone = (l: LedgerLine) => (l.change > 0 ? says.plus.tone : l.change < 0 ? says.minus.tone : undefined);
  const left = (label: string, balance: number) => [t(label), money(Math.abs(balance))] as const;
  const [had, hadAmount] = left(says.before(before), before);
  return {
    ...common(p.name), kind: t('RECEIPT'), period: last ? date(last.day) : '', details: about(p, paper), figures: [], header: [], rows: [], textColumns: 0,
    summary: one && { label: join([t(one.title), said(one, paper)]), value: amount(one), tone: tone(one), lines: [] },
    cards: [{
      title: '', total: [...left(says.left(after), after)],
      rows: [...(before ? [{ title: had, amount: hadAmount }] : []), ...lines.map((l) => ({
        title: t(one && isPaid(l) ? 'This payment' : l.title), detail: one ? '' : said(l, paper), tone: tone(l), amount: ltr((l.change === 0 ? '' : l.change > 0 === way >= 0 ? '+' : MINUS) + amount(l)),
      }))],
    }],
  };
}

/** "40 munn × Rs 350", and how it was paid. */
export const priced = ({ inMunn, money }: Paper, kg: number, rate: number) => `${inMunn(kg)} × ${money(rate)}`;
export const howPaid = ({ t, money }: Paper, p: Pickup) => (cashPaid(p) === 0 ? t(isDirect(p) ? 'Pay later' : 'On account') : onAccount(p) === 0 ? t('Paid in cash') : `${t('Paid in cash')} ${money(cashPaid(p))}`);
export const source = ({ t }: Paper, p: Pickup, people: Map<string, Person>) => (isDirect(p) ? t(sourceName(p, people)) : sourceName(p, people));
/** Each labourer with his weight and wage, then what else was paid, as far as `o` has them. `word` stands before the weight. */
export const wagesAndCosts = ({ t, inMunn }: Paper, e: Entry, people: Map<string, Person>, o: StockInShare, word = ''): [string, string][] => [
  ...(o.labourers ? e.labourerIds.map((id): [string, string] => [`${people.get(id)?.name ?? t('Labourer')}\n${word}${inMunn(stockCost(e).kgEach)}`, e.wages[id] ? rs(e.wages[id]) : t('No wage')]) : []),
  ...(o.expenses ? e.costs.map((c): [string, string] => [t(c.label), rs(c.amount)]) : []),
];

/** All of one stock in: who it was collected from, the labourers, what else was paid, and the full cost when nothing is left out. */
export function stockInPrint(e: Entry, place: string, people: Map<string, Person>, o: StockInShare, words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, money, inMunn, date, common } = paper;
  const cost = stockCost(e);
  const all = o.rates && o.labourers && o.expenses;
  const name = (p: Pickup) => source(paper, p, people);
  const more = wagesAndCosts(paper, e, people, o);
  const extras: PrintReport['extras'] = more.length ? [{
    title: t(!o.labourers || !e.labourerIds.length ? 'Expenses' : o.expenses ? 'Labourers and expenses' : 'Labourers'), header: [t('Description'), t('Amount')], rows: more, total: all ? [t('Total cost'), rs(cost.total)] : undefined,
  }] : undefined;
  return {
    ...common(inMunn(cost.kg)), kind: t('STOCK IN'), period: date(e.day), details: join([place, all && `${t('Total cost')} ${money(cost.total)}`, all && `${money(cost.perMunn)} ${t('per munn')}`]), figures: [],
    header: [t('Workshop'), t('Munn'), ...(o.rates ? [t('Rate per munn'), t('Bill')] : [])], textColumns: 1,
    rows: e.pickups.map((p) => [{ text: name(p) }, { text: munn(p.kg) }, ...(o.rates ? [{ text: rs(p.rate) }, { text: rs(pickupBill(p)) }] : [])]),
    totals: [t('Totals'), munn(cost.kg), ...(o.rates ? ['', rs(cost.sawdust)] : [])],
    extras,
    cards: [{
      title: t('Collected from'), total: o.rates ? [inMunn(cost.kg), rs(cost.sawdust)] : [t('Totals'), inMunn(cost.kg)],
      rows: e.pickups.map((p) => (o.rates ? { title: name(p), detail: priced(paper, p.kg, p.rate), amount: rs(pickupBill(p)), note: howPaid(paper, p) } : { title: name(p), amount: inMunn(p.kg) })),
    }, ...cardsOf(extras)],
  };
}

export function businessPrint(from: string, to: string, all: Entry[], warehouses: Warehouse[], ids: string[], money: boolean, stockNowKg: number | null, words: PrintWords): PrintReport {
  const { t, ltr, typed, money: amount, inMunn, short, period, common, count } = language(words);
  // A cancelled entry is nowhere on paper, as if it was never made.
  const live = all.filter((e) => e.status !== 'Cancelled' && (!ids.length || !e.warehouseId || ids.includes(e.warehouseId))).sort((a, b) => a.day.localeCompare(b.day));
  const [came, went] = [moneyIn(live), moneyOut(live)];
  /** The words have the weight already. */
  const said = (e: Entry) => `${e.title} ${e.detail}`.includes(`${munn(Math.abs(e.weightKg))} munn`);
  const stock: Figure[] = [
    { label: t('Bought'), value: inMunn(sum(live.filter((e) => e.kind === 'StockIn'), (e) => e.weightKg)) },
    { label: t('Sold'), value: inMunn(sum(live.filter((e) => e.kind === 'Truck'), (e) => -e.weightKg)) },
    ...(stockNowKg === null ? [] : [{ label: t('In stock now'), value: inMunn(stockNowKg) }]),
  ];
  const oneDay = from === to;
  const net: Figure = { label: t('Net money'), value: signedRs(came - went), tone: came < went ? 'bad' : 'good' };
  const detail = (e: Entry) => join([typed(e.detail), e.weightKg !== 0 && !said(e) && inMunn(Math.abs(e.weightKg)), money && moneyOf(e) !== e.amount && `${t(e.kind === 'Truck' ? 'Sale' : 'Bill')} ${amount(e.amount)}`]);
  return {
    ...common(t(oneDay ? 'Day book' : 'Business report')), kind: t(oneDay ? 'DAY BOOK' : 'BUSINESS REPORT'), period: period(from, to),
    details: join([ids.length ? warehouses.filter((w) => ids.includes(w.id)).map((w) => w.name).join(', ') : t('All warehouses'), count(live.length, 'entry', 'entries')]),
    figures: [...(money ? [{ label: t('Money in'), value: signedRs(came), tone: 'good' as const }, { label: t('Money out'), value: MINUS + rs(went), tone: 'bad' as const }, net] : []), ...stock],
    header: [t('Date'), t('Description'), ...(money ? [t('Money in'), t('Money out')] : [])], textColumns: 2,
    rows: live.map((e) => [
      { text: short(e.day) }, { text: t(e.title), sub: detail(e) },
      ...(money ? [{ text: moneyOf(e) > 0 ? rs(moneyOf(e)) : '', tone: 'good' as const }, { text: moneyOf(e) < 0 ? rs(moneyOf(e)) : '', tone: 'bad' as const }] : []),
    ]),
    totals: money ? [t('Totals'), '', rs(came), rs(went)] : undefined,
    summary: money ? { ...net, lines: [{ label: t('Money in'), value: rs(came), tone: 'good' }, { label: t('Money out'), value: rs(went), tone: 'bad' }, ...stock] } : { label: '', value: '', lines: stock },
    // The day is said once, at the top.
    cards: [{ title: t('Entries'), rows: live.map((e) => {
      const moved = money ? moneyOf(e) : 0;
      return { ...twoLines(t(e.title), detail(e)), day: oneDay ? undefined : short(e.day), amount: moved ? ltr((moved > 0 ? '+' : MINUS) + rs(moved)) : '', tone: moved > 0 ? 'good' as const : moved < 0 ? 'bad' as const : undefined };
    }) }],
  };
}

/** Who owes whom today. A list that is null may not be seen, so it has no column. */
export function balancesPrint(lists: { toTake: Person[] | null; toGive: Person[] | null; advances: Person[] | null }, words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, date, common, count } = paper;
  const columns = [
    { label: 'To take', people: lists.toTake, amount: (p: Person) => p.balance, tone: 'good' as const },
    { label: 'To give', people: lists.toGive, amount: owedByMe, tone: 'bad' as const },
    { label: 'Advance out', people: lists.advances, amount: advanceLeft, tone: undefined },
  ].flatMap((column) => (column.people ? [{ ...column, people: column.people, total: sum(column.people, column.amount) }] : []));
  // Someone can be in two lists, such as a labourer with an advance and unpaid wages; they get one line.
  const people = [...new Map(columns.flatMap((column) => column.people).map((p) => [p.id, p])).values()];
  const figures = columns.map((column) => ({ label: t(column.label), value: rs(column.total), tone: column.tone }));
  return {
    ...common(t('Balances')), kind: t('BALANCES'), period: date(today()), details: count(people.length, 'person', 'people'), figures,
    summary: { label: '', value: '', lines: figures },
    cards: columns.map((column) => ({ title: t(column.label), total: [t('Totals'), rs(column.total)], rows: column.people.map((p) => ({ title: p.name, detail: about(p, paper), amount: rs(column.amount(p)) })) })),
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
  const { t, ltr, typed, money, inMunn, short, period, common } = language(words);
  const rows = all.filter(({ day }) => !range || (day >= range[0] && day <= range[1])).reverse();
  const number = ({ truck }: PartnerRow) => (truck ? ltr(truckName(truck, t('Truck'))) : t('Stock in'));
  const at = (word: string, rate: number) => `${t(word)} ${t('at')} ${money(rate)}`;
  const names = (list: string[]) => [...new Set(list)].join(', ');
  const share = (list: PartnerRow[]) => sum(list, (row) => row.share.amount);
  const waiting = sum(all, (row) => row.share.amount - row.ready);
  const ready = p.balance - waiting;
  const others = ({ truck, share: s }: PartnerRow) => names(truck && !s.pickups.length ? truck.drops.map((d) => people.get(d.buyerId)?.name ?? t('Buyer')) : s.pickups.map((x) => t(sourceName(x, people))));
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
  const main: Figure = { label: t(ready < 0 ? 'Paid extra' : 'Ready for you'), value: rs(ready), tone: ready < 0 ? 'bad' : 'good' };
  const rest: Figure[] = [{ label: t('Waiting for buyer'), value: rs(waiting) }, { label: t('Your share in all'), value: rs(p.wagesEarned) }, { label: t('Paid to you'), value: rs(p.wagesSettled) }];
  const extras: PrintReport['extras'] = details ? [...rows].reverse().map((row) => ({ title: `${number(row)} · ${short(row.day)}`, header: [t('Description'), t('Amount')], rows: working(row) })) : undefined;
  return {
    ...common(p.name), kind: t('ACCOUNT'), period: span ? period(span[0], span[1]) : '', details: join([t(p.partnerRole === 'Supply' ? 'Supply partner' : 'Collecting partner'), typed(p.phone)]),
    figures: [main, ...rest],
    header: [t('Date'), t('Description'), t('Your share'), t('Ready')], textColumns: 2,
    rows: rows.map((row) => [{ text: short(row.day) }, { text: `${number(row)} · ${inMunn(row.share.kg)}`, sub: others(row) }, { text: rs(row.share.amount), tone: 'good' }, { text: rs(row.ready) }]),
    totals: [t('Totals'), '', rs(share(rows)), rs(sum(rows, (row) => row.ready))],
    extras,
    summary: { ...main, lines: rest },
    cards: [{
      title: t('Your share'), total: rows.length ? [t('Your share'), rs(share(rows))] : undefined,
      rows: rows.map((row) => ({ title: number(row), detail: join([inMunn(row.share.kg), others(row)]), day: short(row.day), amount: ltr('+' + rs(row.share.amount)), note: `${t('Ready')} ${money(row.ready)}`, tone: 'good' as const })),
    }, ...cardsOf(extras)],
  };
}
