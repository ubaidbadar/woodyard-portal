import { describe, expect, it } from 'vitest';
import urduPrint from '../i18n/urdu_print.json';
import urduWeb from '../i18n/urdu_web.json';
import urdu from '../i18n/urdu.json';
import { since, stockListPrint, truckListPrint, type TruckShare } from './list_papers';
import { blankPerson, sum, type Person } from './model';
import type { PrintReport, PrintWords } from './print';
import { toEntry, toTruck } from './read';
import type { StockInShare, Whose } from './stock_cost';
import { isOff, truckMoney } from './truck_money';

// The same stock and trucks, and the same figures, as the phone app's ListPapersTest.
const days = { from: '2026-12-01', to: '2026-12-29' };
const people = new Map(([['ali', 'Ali Workshop', 'Workshop'], ['noor', 'Noor Mill', 'Workshop'], ['imran', 'Imran', 'Labourer'], ['kamran', 'Kamran', 'Partner'], ['madina', 'Al-Madina', 'Buyer'], ['ghani', 'Alghani', 'Buyer']] as [string, string, Person['type']][])
  .map(([id, name, type]) => [id, { ...blankPerson, id, name, type }]));
const entry = (id: string, day: number, pickups: object[], costs: object[], wage: number) =>
  toEntry({ id, kind: 'StockIn', warehouseId: 'w', day: `2026-12-${day}`, labourerIds: ['imran'], pickups, costs, effects: { people: { imran: { wagesEarned: wage } } } } as { id: string });
const stocks = [
  entry('s2', 22, [{ workshopId: 'ali', kg: 2400, rate: 350 }, { workshopId: 'noor', kg: 1200, rate: 340, paidPart: 5000, partnerId: 'kamran' }], [{ label: 'Loader rickshaw', amount: 1500 }, { label: 'Food', amount: 400 }], 1800),
  entry('s1', 15, [{ workshopId: 'ali', kg: 1600, rate: 350, paidCash: true }], [], 1000),
];
const everything = { rates: true, labourers: true, expenses: true };
const stock = (o: StockInShare = everything, whose: Whose = 'All', words: PrintWords = null) => stockListPrint(days, stocks, whose, [], people, o, true, words);

const drop = (buyerId: string, kg: number, rate: number, more = {}) => ({ buyerId, kg, rate, ...more });
const truck = (id: string, day: number, serial: number, drops: { kg: number }[], more = {}) => toTruck({
  id, number: `LES-${id}`, driver: 'Aslam', warehouseId: 'w', kg: sum(drops, (d) => d.kg), drops, loadingLabour: 500, rent: 5000, rentBy: 'Me', avgCostPerMunn: 380, step: 'Delivered', day: `2026-12-${day}`, serial, ...more,
} as { id: string });
const trucks = [
  truck('4', 28, 4, [drop('madina', 7000, 600, { receivedKg: 6920, byFactory: true, paid: 20000 })], { pickups: [{ workshopId: 'ali', kg: 2400, rate: 350 }, { workshopId: 'noor', kg: 1600, rate: 340 }] }),
  truck('3', 20, 2, [drop('ghani', 4000, 620, { paid: 62000 })]),
  // Half of it came back, and he had paid all of it.
  truck('2', 12, 3, [drop('madina', 4000, 500, { paid: 50000, backKg: 2000 })], { returned: { day: '2026-12-13', rent: 0, warehouseId: 'w' } }),
  truck('1', 10, 2, [drop('madina', 4000, 500, { backKg: 4000 })], { returned: { day: '2026-12-11', rent: 0, warehouseId: 'w', byBuyer: true } }),
];
const paid = new Map([['4', 20000], ['3', 62000], ['2', 25000], ['1', 0]]);
const usual: TruckShare = { from: true, bills: true, payments: true, profit: false };
const list = (o: TruckShare = usual, words: PrintWords = null) => truckListPrint(days, trucks, paid, people, o, '', words);

const rupees = (text: string) => Number(text.replace(/\D/g, '')) * (text.includes('\u2212') ? -1 : 1);
const words = (r: PrintReport) => JSON.stringify({ ...r, urdu: undefined });
const lines = (r: PrintReport) => r.figures.map((f) => [f.label, f.value]);

describe('the Stock page as a paper', () => {
  it('has each date in full, and where it was collected', () => {
    const paper = stock();
    expect(paper).toMatchObject({ kind: 'STOCK', title: 'Stock', details: '2 stocks', period: '1 Dec – 29 Dec 2026' });
    expect(lines(paper)).toEqual([['Collected', '130 munn'], ['Total cost', 'Rs 49,900'], ['Cost per munn', 'Rs 384'], ['Sawdust', 'Rs 45,200'], ['Wages', 'Rs 2,800'], ['Expenses', 'Rs 1,900']]);
    expect(paper.rows.map((row) => row.map((cell) => cell.text))).toEqual([['Ali Workshop', '100', 'Rs 35,000'], ['Noor Mill', '30', 'Rs 10,200']]);
    expect(paper.extras!.map((x) => x.title)).toEqual(['22 Dec · 90 munn', '15 Dec · 40 munn']);
    expect(paper.extras![0]!.rows).toEqual([
      ['Ali Workshop\n60 munn × Rs 350 · On account', 'Rs 21,000'], ['Noor Mill\n30 munn × Rs 340 · Paid in cash Rs 5,000 · Partnership', 'Rs 10,200'],
      ['Imran\nWages · 90 munn', 'Rs 1,800'], ['Loader rickshaw', 'Rs 1,500'], ['Food', 'Rs 400'],
    ]);
    // The phone page has the same tables.
    expect(paper.cards.map((card) => card.title)).toEqual(['Collected from', '22 Dec · 90 munn', '15 Dec · 40 munn']);
    expect(sum(paper.extras!, (x) => rupees(x.total![1]))).toBe(49900);
  });

  it('adds up, also with only one tab of it', () => {
    const totals = (['All', 'Mine', 'Shared'] as const).map((whose) => {
      const paper = stock(everything, whose);
      for (const x of paper.extras!) expect(sum(x.rows, ([, value]) => rupees(value))).toBe(rupees(x.total![1]));
      return rupees(lines(paper).find(([label]) => label === 'Total cost')![1]!);
    });
    expect(totals[1]! + totals[2]!).toBe(totals[0]);
    expect(stock(everything, 'Shared').details).toBe('1 stock · Partnership');
  });

  it('says nothing of what is not ticked', () => {
    expect(words(stock({ rates: false, labourers: false, expenses: false }))).not.toMatch(/Rs |Imran|rickshaw/);
    expect(words(stock({ ...everything, labourers: false }))).not.toMatch(/Total cost|Imran/);
  });

  it('begins with the first record when all dates are chosen', () => {
    expect(since({ from: '2000-01-01', to: '2026-12-29' }, ['2026-12-22', '2026-11-03'])).toEqual({ from: '2026-11-03', to: '2026-12-29' });
    expect(since(days, ['2026-12-22'])).toEqual(days);
  });
});

describe('the Trucks page as a paper', () => {
  it('says where each was filled, and what is left', () => {
    const paper = list();
    expect(paper).toMatchObject({ kind: 'TRUCKS', details: '3 trucks', summary: { label: 'Left to take', value: 'Rs 83,800' } });
    expect(paper.summary!.lines.map((line) => [line.label, line.value])).toEqual([['Received', 'Rs 107,000'], ['Total sale', 'Rs 190,800'], ['Sent', '375 munn'], ['At factory', '373 munn'], ['Came back', '50 munn']]);
    expect(paper.rows.map((row) => row.map((cell) => cell.text))).toEqual([['Al-Madina', '223', 'Rs 128,800'], ['Alghani', '100', 'Rs 62,000']]);
    const [from, first, , back] = paper.extras!;
    expect(from).toMatchObject({ rows: [['Ali Workshop', '60 munn'], ['Noor Mill', '40 munn'], ['My stock', '275 munn']], total: ['Sent', '375 munn'] });
    expect(first).toMatchObject({
      title: '28 Dec · Al-Madina #4', total: ['Left to take', 'Rs 83,800'],
      rows: [['From Ali Workshop', '60 munn'], ['From Noor Mill', '40 munn'], ['From my stock', '75 munn'], ['Sent\nLES-4 · Aslam', '175 munn'], ['At factory\n2 munn less', '173 munn'], ['Bill\n173 munn × Rs 600', 'Rs 103,800'], ['Received', 'Rs 20,000']],
    });
    // Of the one that came back he had paid more than the rest of it costs. The cancelled one is nowhere.
    expect(back!.rows).toEqual(expect.arrayContaining([['His advance with you', 'Rs 25,000'], ['Came back\n13 Dec', '50 munn']]));
    expect(paper.extras).toHaveLength(4);
    const each = (name: string) => sum(paper.extras!.slice(1), (x) => sum(x.rows.filter(([label]) => label.startsWith(name)), ([, value]) => rupees(value)));
    expect([each('Bill'), each('Received'), sum(paper.extras!.slice(1), (x) => rupees(x.total![1]))]).toEqual([190800, 107000, 83800]);
  });

  it('has the profit only when it is ticked, and no money for who may not see it', () => {
    expect(words(list())).not.toMatch(/rofit|cost/);
    const own = list({ ...usual, profit: true });
    expect(rupees(own.summary!.lines.find((line) => line.label === 'Profit')!.value)).toBe(sum(trucks.filter((x) => !isOff(x)), (x) => truckMoney(x).profit));
    expect(words(list({ from: false, bills: false, payments: false, profit: false }))).not.toMatch(/Rs |Ali/);
  });
});

it('has no English words on the Urdu papers', () => {
  const all = { ...urdu, ...urduWeb, ...urduPrint };
  const names = new Set([...[...people.values()].flatMap((p) => p.name.split(/[ -]/)), 'LES', 'Aslam', 'Rs', 'Loader', 'rickshaw']);
  for (const paper of [stock(everything, 'All', all), list({ ...usual, profit: true }, all)]) {
    const said = [paper.kind, paper.period, paper.title, paper.details, paper.header, paper.totals, paper.figures.map((f) => [f.label, f.value]), paper.rows.map((row) => row.map((cell) => cell.text)), paper.extras!.map((x) => [x.title, x.header, x.rows, x.total])].flat(5).join(' ');
    expect([...said.matchAll(/[A-Za-z]{2,}/g)].map(([word]) => word).filter((word) => !names.has(word))).toEqual([]);
  }
});
