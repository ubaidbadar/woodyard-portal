import type { Days } from './days';
import { isAll } from './days';
import { munn, rs, rsMinus } from './format';
import { pickupBill, sum, type Entry, type Person, type Truck, type Warehouse } from './model';
import { cardsOf, DOT, howPaid, join, language, priced, source, wagesAndCosts, type Paper, type PrintReport, type PrintWords } from './print';
import { costPerMunn, partOf, pickupsOf, stockCost, whoseIs, type StockInShare, type Whose } from './stock_cost';
import { backKg, billKg, dropPaid, factoryKg, fullBill, isOff, isWeighed, stockKg, truckBill, truckLetGo, truckMoney, truckTo } from './truck_money';

/*
 * The Stock and Trucks pages as papers: all of the chosen days together, who it came from or went to, then each one in full.
 * The same content as the phone app's ListPapers.kt.
 */

/** What the list of trucks holds besides dates, buyers and munn. `payments` go with `bills`, for who may see balances. */
export interface TruckShare { from: boolean; bills: boolean; payments: boolean; profit: boolean }
type Line = [name: string, value: string];

/** From the first day of `dates` when all are chosen. */
export const since = (days: Days, dates: string[]): Days => (isAll(days) ? { from: dates.reduce((a, b) => (b < a ? b : a), days.to), to: days.to } : days);
const spanOf = ({ period }: Paper, days: Days, list: { day: string }[]) => { const { from, to } = since(days, list.map((x) => x.day)); return period(from, to); };
/** Each day with its month, and its year when they are not all of one. */
const dayOf = ({ date, short }: Paper, list: { day: string }[]) => (new Set(list.map((x) => x.day.slice(0, 4))).size > 1 ? date : short);
const figures = (lines: Line[]) => lines.map(([label, value]) => ({ label, value }));
const lined = (name: string, more: string) => (more ? `${name}\n${more}` : name);
/** What stands under the same key together, in the order it first came. */
function grouped<T>(list: T[], key: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of list) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return [...groups.values()];
}

/** The `list`, newest first, or only the part of them that is `whose`. `partners`: say which purchases are shared. */
export function stockListPrint(days: Days, list: Entry[], whose: Whose, warehouses: Warehouse[], people: Map<string, Person>, o: StockInShare, partners: boolean, words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, typed, inMunn, common, count } = paper;
  const stocks = list.filter((e) => pickupsOf(e, whose).length);
  const place = (id: string | null) => { const w = warehouses.find((one) => one.id === id); return typed(w?.name || w?.city || ''); };
  const several = new Set(stocks.map((e) => e.warehouseId)).size > 1;
  const day = dayOf(paper, stocks);
  const inFull = (e: Entry) => whose === 'All' || whoseIs(e) === whose;
  const full = o.rates && o.labourers && o.expenses;
  const picks = stocks.flatMap((e) => pickupsOf(e, whose));
  const kg = sum(picks, (p) => p.kg);
  const sawdust = sum(picks, pickupBill);
  const cost = sum(stocks, (e) => partOf(e, whose).cost);
  // Of a stock in that is only partly in this list, its part of the wages and expenses is one amount.
  const spent: [string, number][] = stocks.every(inFull)
    ? [...(o.labourers ? [['Wages', sum(stocks, (e) => stockCost(e).wages)] as [string, number]] : []), ...(o.expenses ? [['Expenses', sum(stocks, (e) => stockCost(e).other)] as [string, number]] : [])]
    : o.labourers && o.expenses ? [['Labourers and expenses', cost - sawdust]] : [];
  const parts: Line[] = [...(o.rates ? [[t('Sawdust'), rs(sawdust)] as Line] : []), ...spent.filter(([, amount]) => amount > 0).map(([name, amount]): Line => [t(name), rs(amount)])];
  const whole: Line[] = full ? [[t('Total cost'), rs(cost)], [t('Cost per munn'), rs(costPerMunn(cost, kg))]] : [];
  const from = grouped(picks, (p) => `${p.workshopId}|${source(paper, p, people)}`)
    .map((his) => ({ name: source(paper, his[0]!, people), kg: sum(his, (p) => p.kg), bill: sum(his, pickupBill) })).sort((a, b) => b.kg - a.kg);
  const extras: PrintReport['extras'] = stocks.map((e) => {
    const part = partOf(e, whose);
    const its = pickupsOf(e, whose);
    const rest = part.cost - sum(its, pickupBill);
    return {
      title: join([day(e.day), inMunn(part.kg), !inFull(e) && `${t('part of')} ${inMunn(stockCost(e).kg)}`, several && place(e.warehouseId)]), header: [t('Description'), t('Amount')],
      rows: [
        ...its.map((p): Line => [
          lined(source(paper, p, people), join([o.rates && priced(paper, p.kg, p.rate), o.rates && howPaid(paper, p), partners && whose === 'All' && p.partnerId && t('Partnership')])),
          o.rates ? rs(pickupBill(p)) : inMunn(p.kg),
        ]),
        ...(inFull(e) ? wagesAndCosts(paper, e, people, o, t('Wages') + DOT) : o.labourers && o.expenses && rest > 0 ? [[t('Labourers and expenses'), rs(rest)] as Line] : []),
      ],
      total: full ? [t('Total cost'), rs(part.cost)] : undefined,
    };
  });
  return {
    ...common(t('Stock')), kind: t('STOCK'), period: spanOf(paper, days, stocks),
    details: join([!several && place(stocks[0]?.warehouseId ?? ''), count(stocks.length, 'stock', 'stocks'), whose !== 'All' && t(whose === 'Mine' ? 'Only mine' : 'Partnership')]),
    figures: figures([[t('Collected'), inMunn(kg)], ...whole, ...parts]),
    header: [t('Collected from'), t('Munn'), ...(o.rates ? [t('Bill')] : [])], textColumns: 1,
    rows: from.map((x) => [{ text: x.name }, { text: munn(x.kg) }, ...(o.rates ? [{ text: rs(x.bill) }] : [])]),
    totals: [t('Totals'), munn(kg), ...(o.rates ? [rs(sawdust)] : [])],
    extras,
    summary: { label: t('Collected'), value: inMunn(kg), lines: figures([...parts, ...whole]) },
    cards: [{
      title: t('Collected from'), total: o.rates ? [inMunn(kg), rs(sawdust)] : [t('Totals'), inMunn(kg)],
      rows: from.map((x) => (o.rates ? { title: x.name, detail: inMunn(x.kg), amount: rs(x.bill) } : { title: x.name, amount: inMunn(x.kg) })),
    }, ...cardsOf(extras)],
  };
}

/** `trucks`, newest first, without the cancelled ones; `paid` is how much of each is received, and `only` which of them these are ("Open"). */
export function truckListPrint(days: Days, trucks: Truck[], paid: Map<string, number>, people: Map<string, Person>, o: TruckShare, only: string, words: PrintWords): PrintReport {
  const paper = language(words);
  const { t, typed, ltr, inMunn, short, common, count } = paper;
  const live = trucks.filter((x) => !isOff(x)).map((x) => ({ ...x, money: truckMoney(x), got: paid.get(x.id) ?? 0 }));
  const day = dayOf(paper, live);
  const gainWord = (profit: number, shared: boolean) => t(profit < 0 ? 'Loss' : shared ? 'Your profit' : 'Profit');
  const change = (kg: number) => (Math.abs(kg) < 0.005 ? t('Same weight') : `${inMunn(Math.abs(kg))} ${t(kg < 0 ? 'less' : 'more')}`);
  const less = (amount: number) => ltr(`−${rs(amount)}`);
  const bill = sum(live, truckBill);
  const letGo = sum(live, truckLetGo);
  const received = sum(live, (x) => x.got);
  const left = Math.max(0, bill - letGo - received);
  const profit = sum(live, (x) => x.money.profit);
  const sent: Line = [t('Sent'), inMunn(sum(live, (x) => x.kg))];
  const sale: Line = [t('Total sale'), rs(bill)];
  const got: Line = [t('Received'), rs(received)];
  const weights: Line[] = [
    ...(live.some(isWeighed) ? [[t('At factory'), inMunn(sum(live, factoryKg))] as Line] : []), ...(live.some((x) => backKg(x) > 0) ? [[t('Came back'), inMunn(sum(live, backKg))] as Line] : []),
  ];
  const gain: Line[] = o.profit ? [[t('Total cost'), rs(sum(live, (x) => x.money.sawdust + x.money.costs))], [gainWord(profit, live.some((x) => x.money.partners)), ltr(rsMinus(profit))]] : [];
  // What each buyer has to pay for; the same truck can have two of them.
  const to = grouped(live.flatMap((x) => x.drops.map((drop) => ({ id: x.id, drop, name: x.soldTo ? x.number : people.get(drop.buyerId)?.name ?? t('Buyer') }))), (x) => x.name)
    .map((his) => ({ name: his[0]!.name, trucks: new Set(his.map((x) => x.id)).size, kg: sum(his, (x) => billKg(x.drop)), bill: sum(his, (x) => fullBill(x.drop)) })).sort((a, b) => b.kg - a.kg);
  const pays = sum(to, (x) => x.kg);
  const mine = sum(live, stockKg);
  const sources = [
    ...grouped(live.flatMap((x) => x.pickups), (p) => `${p.workshopId}|${source(paper, p, people)}`).map((his) => ({ name: source(paper, his[0]!, people), kg: sum(his, (p) => p.kg) })).sort((a, b) => b.kg - a.kg),
    ...(mine > 0 ? [{ name: t('My stock'), kg: mine }] : []),
  ];
  const extras: PrintReport['extras'] = [
    ...(o.from && sources.length ? [{ title: t('Collected from'), header: [t('Description'), t('Munn')] as Line, rows: sources.map((x): Line => [x.name, inMunn(x.kg)]), total: sent }] : []),
    ...live.map((x) => {
      // He gave more than the bill is now: a truck that came back.
      const advance = x.returned ? Math.max(0, sum(x.drops, (d) => dropPaid(x, d)) - x.money.sale) : 0;
      const costs = x.money.sawdust + x.money.costs;
      const rows: Line[] = [
        ...(o.from ? x.pickups.map((p): Line => [t('From {name}').replace('{name}', () => typed(source(paper, p, people))), inMunn(p.kg)]) : []),
        ...(o.from && stockKg(x) > 0 ? [[t('From my stock'), inMunn(stockKg(x))] as Line] : []),
        [lined(t('Sent'), join([!x.soldTo && typed(x.number), typed(x.driver), !x.soldTo && x.step !== 'Delivered' && !x.returned && t('On road')])), inMunn(x.kg)],
        ...(isWeighed(x) ? [[lined(t('At factory'), change(factoryKg(x) - x.kg)), inMunn(factoryKg(x))] as Line] : []),
        ...(x.returned ? [[lined(t('Came back'), short(x.returned.day)), inMunn(backKg(x))] as Line] : []),
        ...(o.bills ? x.drops.map((d): Line => [lined(x.drops.length === 1 ? t('Bill') : people.get(d.buyerId)?.name ?? t('Buyer'), priced(paper, billKg(d), d.rate)), rs(fullBill(d))]) : []),
        ...(o.bills && truckLetGo(x) > 0 ? [[t('Let go'), less(truckLetGo(x))] as Line] : []),
        ...(o.profit ? [
          [t('Total cost'), rs(costs)] as Line, ...x.money.shares.map((s): Line => [lined(people.get(s.partnerId)?.name ?? t('Partner'), t('Partnership')), rs(s.amount)]),
          [gainWord(x.money.profit, x.money.partners), ltr(rsMinus(x.money.profit))] as Line,
        ] : []),
        ...(o.payments ? [[t('Received'), rs(x.got)] as Line] : []), ...(o.payments && advance > 0 ? [[t('His advance with you'), rs(advance)] as Line] : []),
      ];
      return { title: join([day(x.day), typed(truckTo(x, people))]), header: [t('Description'), t('Amount')] as Line, rows, total: o.payments ? [t('Left to take'), rs(Math.max(0, x.money.sale - x.got))] as Line : undefined };
    }),
  ];
  const main: Line = o.payments ? [t('Left to take'), rs(left)] : o.bills ? sale : sent;
  const lines: Line[] = [...(o.payments ? [got] : []), ...(o.bills ? [sale] : []), ...(o.payments && letGo > 0 ? [[t('Let go'), less(letGo)] as Line] : []), sent, ...weights, ...gain];
  const trucksOf = (n: number) => count(n, 'truck', 'trucks');
  return {
    ...common(t('Trucks')), kind: t('TRUCKS'), period: spanOf(paper, days, live), details: join([trucksOf(live.length), t(only)]),
    figures: figures([sent, ...(o.bills ? [sale] : []), ...(o.payments ? [got, main] : []), ...weights, ...gain]),
    header: [t('Sold to'), t('Munn'), ...(o.bills ? [t('Bill')] : [])], textColumns: 1,
    rows: to.map((x) => [{ text: x.name }, { text: munn(x.kg) }, ...(o.bills ? [{ text: rs(x.bill) }] : [])]),
    totals: [t('Totals'), munn(pays), ...(o.bills ? [rs(bill)] : [])],
    extras,
    summary: { label: main[0], value: main[1], bar: o.payments && bill > 0 ? Math.min(1, received / bill) : undefined, lines: figures(lines.filter((line) => line !== main)) },
    cards: [{
      title: t('Sold to'), total: o.bills ? sale : [t('Totals'), inMunn(pays)],
      rows: to.map((x) => (o.bills ? { title: x.name, detail: join([trucksOf(x.trucks), inMunn(x.kg)]), amount: rs(x.bill) } : { title: x.name, detail: trucksOf(x.trucks), amount: inMunn(x.kg) })),
    }, ...cardsOf(extras)],
  };
}
