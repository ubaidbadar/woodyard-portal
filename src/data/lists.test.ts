import { describe, expect, it } from 'vitest';
import { matchEntries } from './lists';
import { blankPerson } from './model';
import { toEntry } from './read';

const people = [{ ...blankPerson, id: 'h', name: 'Haji Nisar', names: { en: 'Haji Nisar', ur: '' } }];
const entry = (id: string, title: string, detail: string, amount: number, personIds: string[]) => toEntry({ id, kind: 'Advance', title, detail, amount, day: '2026-12-23', personIds } as { id: string });
const entries = [entry('advance', 'Advance to Haji Nisar', 'cash', -75000, ['h']), entry('stock', 'Stock in · 13.75 munn', 'Lahore · 1 workshop', -6600, ['h']), entry('truck', 'Truck LES-4521', 'Al-Madina', 104000, ['m'])];
const find = (text: string) => matchEntries(entries, text, people).map((e) => e.id);

describe('finding an entry', () => {
  it('by name, amount or truck', () => {
    // A stock in does not have the workshop's name in it.
    expect(find('haji')).toEqual(['advance', 'stock']);
    for (const amount of ['75,000', '75000', 'Rs 75,000']) expect(find(amount)).toEqual(['advance']);
    expect(find('les-45')).toEqual(['truck']);
    expect(find('zzz')).toEqual([]);
    expect(find(' ')).toEqual([]);
  });
});
