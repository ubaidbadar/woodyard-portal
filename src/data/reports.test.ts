import { describe, expect, it } from 'vitest';
import { toEntry, toPerson } from './read';
import { balancesPrint, businessPrint, ledgerReport, stockInPrint } from './print';
import { monthRange } from './reports';
import { column, workbook } from './xlsx';

const day = '2026-12-22';
const people = new Map([toPerson({ id: 'ali', name: 'Ali Workshop', cityId: 'lhr' }, true), ...['imran', 'bilal'].map((id) => toPerson({ id, name: id, type: 'Labourer' })), toPerson({ id: 'b', name: 'Madina', type: 'Buyer' })].map((p) => [p.id, p]));
const stock = toEntry({ id: 's', kind: 'StockIn', day, title: 'Stock in · 100 munn', detail: 'Lahore', amount: -35000, weightKg: 4000, warehouseId: 'w', labourerIds: ['imran', 'bilal'], pickups: [{ workshopId: 'ali', kg: 4000, rate: 350 }] });
const rent = toEntry({ id: 'e', kind: 'Expense', day, title: 'Tea', amount: -500, warehouseId: 'w', typeId: 'tea' });
const all = { rates: true, labourers: true, expenses: true };

describe('reports', () => {
  it('works out month ends, also over a new year', () => {
    expect(monthRange(1, '2026-01-15')).toEqual(['2025-12-01', '2025-12-31']);
  });
  it('prints what was ticked only, in the chosen language', () => {
    expect(JSON.stringify(stockInPrint(stock, 'Lahore', people, { rates: false, labourers: true, expenses: false }, null))).not.toContain('Rs');
    const urdu = stockInPrint(stock, 'Lahore', people, all, { Munn: 'من' });
    expect(urdu).toMatchObject({ urdu: true, details: expect.stringContaining('دسمبر') });
    expect(urdu.header).toContain('من');
  });
  it('a ledger on paper runs oldest first and ends on the balance', () => {
    const line = (id: string, on: string, change: number, balanceAfter: number) => ({ id, title: id, detail: '', change, balanceAfter, day: on, hasSlip: false, cancelled: false, entryId: '', measure: 'Balance' as const, paid: 0 });
    const paper = ledgerReport(people.get('b')!, [line('two', '2026-12-02', -40, 60), line('one', '2026-12-01', 100, 100)], null, { details: false, balance: true }, null);
    expect(paper.rows.map((row) => row[1]!.text)).toEqual(['one', 'two']);
    expect(paper.figures.map((f) => f.value)).toEqual(['Rs 100', '\u2212Rs 40', 'Rs 60']);
  });
  it('leaves what was cancelled out of every paper', () => {
    const wrong = toEntry({ id: 'x', kind: 'Expense', day, title: 'Wrong', amount: -900, status: 'Cancelled' });
    expect(businessPrint(day, day, [rent, wrong], [], [], true, null, null)).toEqual(businessPrint(day, day, [rent], [], [], true, null, null));
    const line = (id: string, cancelled: boolean) => ({ id, title: id, detail: '', change: 100, balanceAfter: 100, day, hasSlip: false, cancelled, entryId: '', measure: 'Balance' as const, paid: 0 });
    const paper = (lines: ReturnType<typeof line>[]) => ledgerReport(people.get('b')!, lines, null, { details: true, balance: true }, null);
    expect(paper([line('wrong', true), line('right', false)])).toEqual(paper([line('right', false)]));
  });
  it('puts everyone on one line of the balances, and leaves out a list that may not be seen', () => {
    const buyer = { ...people.get('b')!, balance: 900 };
    const labourer = { ...people.get('imran')!, balance: 0 };
    const paper = balancesPrint({ toTake: [buyer], toGive: [labourer], advances: [labourer] }, null);
    expect(paper.rows.map((row) => row[0]!.text)).toEqual(['Madina', 'imran']);
    expect(paper.rows[0]!.map((cell) => cell.text)).toEqual(['Madina', 'Rs 900', '', '']);
    expect(balancesPrint({ toTake: [buyer], toGive: null, advances: null }, null)).toMatchObject({ header: ['Name', 'To take'], totals: ['Totals', 'Rs 900'] });
  });
  it('makes a zip Excel can read', async () => {
    expect(column(27)).toBe('AB');
    const text = await workbook([{ name: 'People', rows: [['Name'], ['A & B'], [5]] }]).text();
    expect(text.startsWith('PK')).toBe(true);
    expect(text).toContain('A &amp; B');
    expect(text).toContain('<v>5</v>');
  });
});
