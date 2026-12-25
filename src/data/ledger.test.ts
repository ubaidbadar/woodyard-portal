import { describe, expect, it } from 'vitest';
import { blankPerson } from './model';
import { ledgerReport } from './print';
import { toLedger } from './read';

const shop = { ...blankPerson, id: 'h', name: 'Haji Nisar', type: 'Workshop' as const, balance: 366300, advanceGiven: 381480, advanceUsed: 15180 };
const line = (id: string, title: string, change: number, day: number) => ({ id, title, change, day: `2026-12-${day}`, measure: 'AdvanceLeft', entryId: id });
/** As they were saved, newest first. */
const saved = [line('4', 'Advance given', 75000, 23), line('3', 'Stock in', -6600, 24), line('2', 'Stock in', -8580, 20), line('1', 'Advance given', 306480, 25)];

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
