import { describe, expect, it } from 'vitest';
import { toEntry, toPerson, toTruck } from './read';
import { ledgerReport, stockPrint } from './print';
import { dayBookText, monthRange, periodRange, profitReport, sellerCounts, stockReport, stockReportText } from './reports';
import { column, workbook } from './xlsx';

const day = '2026-12-22';
const people = new Map([toPerson({ id: 'ali', name: 'Ali Workshop', city: 'Lahore' }, true), ...['imran', 'bilal'].map((id) => toPerson({ id, name: id, type: 'Labourer' })), toPerson({ id: 'b', name: 'Madina', type: 'Buyer' })].map((p) => [p.id, p]));
const stock = toEntry({ id: 's', kind: 'StockIn', day, title: 'Stock in · 100 munn', detail: 'Lahore', amount: -35000, weightKg: 4000, warehouseId: 'w', labourerIds: ['imran', 'bilal'], pickups: [{ workshopId: 'ali', kg: 4000, rate: 350 }] });
const rent = toEntry({ id: 'e', kind: 'Expense', day, title: 'Tea', amount: -500, warehouseId: 'w', typeId: 'tea' });
const all = { money: true, advance: true, who: true };

describe('reports', () => {
  it('works out month ends, also over a new year', () => {
    expect(monthRange(1, '2026-01-15')).toEqual(['2025-12-01', '2025-12-31']);
    expect(periodRange('3 months', '2026-03-15', '', '')).toEqual(['2026-01-01', '2026-03-15']);
    expect(periodRange('Pick dates', day, '2026-02-02', '2026-01-01')).toEqual(['2026-01-01', '2026-02-02']);
  });
  it('splits a run equally, and counts only the chosen labourer', () => {
    const r = stockReport(day, day, [stock], people, new Map(), []);
    expect(r.workshops[0]).toMatchObject({ kg: 4000, bill: 35000, rate: 350, advanceLeftAfter: null });
    expect(stockReport(day, day, [stock], people, new Map(), ['bilal'])).toMatchObject({ kg: 2000, bill: 17500 });
    expect(stockReportText(r, { money: false, advance: false, who: true })).toBe('Stock report Tuesday, 22 Dec 2026\nCollected: 100 munn\n\nAli Workshop · 100 munn\nbilal 50, imran 50 munn\n\nBy labourer\nbilal · 50 munn\nimran · 50 munn');
  });
  it('never puts rupees in a day book text without the money tick', () => {
    expect(dayBookText(day, [stock, rent], false)).not.toContain('Rs');
    expect(dayBookText(day, [stock, rent], true)).toContain('Money out: Rs 35,500');
  });
  it('profit is truck profit minus expenses, without cancelled trucks', () => {
    const truck = (id: string) => toTruck({ id, warehouseId: 'w', day, kg: 400, avgCostPerMunn: 300, drops: [{ buyerId: 'b', kg: 400, rate: 500 }], loadingLabour: 100 });
    const cancelled = toEntry({ id: 'c', kind: 'Truck', status: 'Cancelled', refId: 't2', day });
    expect(profitReport([stock, rent, cancelled], [truck('t1'), truck('t2')], people, 'w', new Map([['tea', 'Tea and food']]), () => 0)).toMatchObject({
      sales: 5000, sawdust: 3000, truckCosts: 100, expenses: 500, profit: 1400, byType: [['Tea and food', 500]], weekly: [0, 0, 0, 1900],
    });
  });
  it('prints what was ticked only, in the chosen language', () => {
    const r = stockReport(day, day, [stock], people, new Map(), []);
    expect(JSON.stringify(stockPrint(r, { ...all, money: false }, null))).not.toContain('Rs');
    const urdu = stockPrint(r, all, { Workshop: 'ورکشاپ' });
    expect(urdu).toMatchObject({ urdu: true, details: expect.stringContaining('دسمبر') });
    expect(urdu.header[0]).toBe('ورکشاپ');
  });
  it('a ledger on paper runs oldest first and ends on the balance', () => {
    const line = (id: string, on: string, change: number, balanceAfter: number) => ({ id, title: id, detail: '', change, balanceAfter, day: on, hasSlip: false, cancelled: false, measure: 'Balance' as const, paid: 0 });
    const paper = ledgerReport(people.get('b')!, [line('two', '2026-12-02', -40, 60), line('one', '2026-12-01', 100, 100)], null, { details: false, balance: true }, null);
    expect(paper.rows.map((row) => row[1]!.text)).toEqual(['one', 'two']);
    expect(paper.figures.map((f) => f.value)).toEqual(['Rs 0', '+Rs 100', '\u2212Rs 40', 'Rs 60']);
  });
  it('lists cash sellers by name, beside the workshops, also when they have no id', () => {
    const cash = toEntry({ id: 'c', kind: 'StockIn', day, weightKg: 1200, pickups: [{ kg: 400, rate: 350, seller: 'Akram', paidCash: true }, { kg: 400, rate: 350, seller: 'akram ', paidCash: true }, { kg: 400, rate: 300, seller: '', paidCash: true }] });
    const r = stockReport(day, day, [stock, cash], people, new Map(), []);
    expect(r.workshops.map((w) => [w.name, w.kg, w.direct])).toEqual([['Ali Workshop', 4000, false], ['akram', 800, true], ['Cash purchase', 400, true]]);
    expect(sellerCounts(r)).toEqual([[1, 'workshop'], [2, 'cash sellers']]);
    expect(stockPrint(r, all, null).header[0]).toBe('Seller');
    expect(profitReport([stock, cash], [], people, '', new Map(), () => 0)).toMatchObject({ boughtKg: 5200, bought: 45000 });
  });
  it('makes a zip Excel can read', async () => {
    expect(column(27)).toBe('AB');
    const text = await workbook([{ name: 'People', rows: [['Name'], ['A & B'], [5]] }]).text();
    expect(text.startsWith('PK')).toBe(true);
    expect(text).toContain('A &amp; B');
    expect(text).toContain('<v>5</v>');
  });
});
