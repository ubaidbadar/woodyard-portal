import { describe, expect, it } from 'vitest';
import { blankPerson } from './model';
import { ledgerReport, stockInPrint } from './print';
import { toEntry, toLedger } from './read';
import { stockCost } from './stock_cost';

const shop = { ...blankPerson, id: 'h', name: 'Haji Nisar', type: 'Workshop' as const, balance: 366300, advanceGiven: 381480, advanceUsed: 15180 };
const line = (id: string, title: string, change: number, day: number) => ({ id, title, change, day: `2026-12-${day}`, measure: 'AdvanceLeft', entryId: id });
/** As they were saved, newest first. */
const saved = [line('4', 'Advance given', 75000, 23), line('3', 'Stock in', -6600, 24), line('2', 'Stock in', -8580, 20), line('1', 'Advance given', 306480, 25)];

describe('one stock in', () => {
  const e = toEntry({ id: 's', kind: 'StockIn', day: '2026-12-22', labourerIds: ['imran', 'bilal'], pickups: [{ workshopId: 'h', kg: 4000, rate: 350 }, { kg: 2000, rate: 340, seller: 'Akram', paidCash: true }], costs: [{ label: 'Loader rickshaw', amount: 1500 }], effects: { people: { imran: { wagesEarned: 1500 }, h: { balance: -35000 } } } } as { id: string });
  const people = new Map([['h', shop]]);

  it('adds up all that was paid', () => {
    expect(stockCost(e)).toEqual({ kg: 6000, sawdust: 52000, wages: 1500, other: 1500, total: 55000, perMunn: 367, kgEach: 3000 });
  });

  it('its PDF holds what was ticked, and a total only when nothing is left out', () => {
    const full = stockInPrint(e, 'Lahore', people, { rates: true, labourers: true, expenses: true }, null);
    expect(full.rows.map((row) => row.map((cell) => cell.text))).toEqual([['Haji Nisar', '100', 'Rs 350', 'Rs 35,000'], ['Akram', '50', 'Rs 340', 'Rs 17,000']]);
    expect(full.extras?.[0]?.rows).toEqual([['Labourer\n75 munn', 'Rs 1,500'], ['Labourer\n75 munn', 'No wage'], ['Loader rickshaw', 'Rs 1,500']]);
    expect([full.title, full.details, full.extras?.[0]?.total]).toEqual(['150 munn', 'Lahore · Total cost Rs 55,000 · Rs 367 per munn', ['Total cost', 'Rs 55,000']]);
    // The phone page has the same, with how each was paid.
    expect(full.cards[0]).toMatchObject({ total: ['150 munn', 'Rs 52,000'], rows: [{ title: 'Haji Nisar', detail: '100 munn × Rs 350', amount: 'Rs 35,000', note: 'On account' }, { title: 'Akram', note: 'Paid in cash' }] });
    expect(full.cards[1]!.rows[1]).toMatchObject({ title: 'Labourer', detail: '75 munn', amount: 'No wage' });
    const part = stockInPrint(e, 'Lahore', people, { rates: false, labourers: true, expenses: false }, null);
    expect(part.cards[0]).toMatchObject({ total: ['Totals', '150 munn'], rows: [{ title: 'Haji Nisar', amount: '100 munn' }, { title: 'Akram', amount: '50 munn' }] });
    expect(JSON.stringify(part)).not.toContain('Total cost');
    const titleOf = (labourerIds: string[]) => stockInPrint({ ...e, labourerIds }, 'Lahore', people, { rates: true, labourers: true, expenses: true }, null).extras?.[0]?.title;
    expect([titleOf(['imran']), titleOf([])]).toEqual(['Labourers and expenses', 'Expenses']);
  });
});

describe('entries saved later for an earlier day', () => {
  it('stand at their date, and every balance follows the dates', () => {
    expect(toLedger(shop, saved).map((l) => [l.id, l.balanceAfter])).toEqual([['1', 366300], ['3', 59820], ['4', 66420], ['2', -8580]]);
  });

  it('the PDF ends with what the page shows', () => {
    const pdf = ledgerReport(shop, toLedger(shop, saved), null, { details: true, balance: true }, null);
    expect(pdf.figures.map((f) => f.value)).toEqual(['Rs 381,480', '\u2212Rs 15,180', 'Rs 366,300']);
    expect(pdf.figures.map((f) => f.label)).toEqual(['Advance given', 'Used in bills', 'Advance left']);
    expect(pdf.rows.map((row) => row.at(-1)?.text)).toEqual(['\u2212Rs 8,580', 'Rs 66,420', 'Rs 59,820', 'Rs 366,300']);
  });

  it('the opening balance comes first, whatever day it was typed', () => {
    const lines = toLedger({ ...shop, balance: 4000, advanceGiven: 5000, advanceUsed: 1000 }, [line('2', 'Stock in', -1000, 20), line('1', 'Opening balance', 5000, 25)]);
    expect(lines.map((l) => [l.id, l.balanceAfter])).toEqual([['2', 4000], ['1', 5000]]);
  });
});
