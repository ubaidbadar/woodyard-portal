import { describe, expect, it } from 'vitest';
import { lastLabourers, startWorkshops } from './habits';
import type { Entry } from './model';

const run = (workshops: string[], labourerIds: string[] = []) => ({ labourerIds, pickups: workshops.map((workshopId) => ({ workshopId })) }) as unknown as Entry;
const shops = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));

describe('what Stock in starts with', () => {
  it('puts the workshop it was opened from first, then the three used most', () => {
    const runs = [run(['c', 'b']), run(['b', 'd']), run(['b', 'c'])];
    expect(startWorkshops(runs, shops)).toEqual(['b', 'c', 'd']);
    expect(startWorkshops(runs, shops, 'e')).toEqual(['e', 'b', 'c']);
    // Before the first stock in, the first three wait there.
    expect(startWorkshops([], shops)).toEqual(['a', 'b', 'c']);
  });

  it('takes the labourers of the newest run who are still there', () => {
    expect(lastLabourers([run([], ['x', 'gone']), run([], ['y'])], [{ id: 'x' }, { id: 'y' }])).toEqual(['x']);
  });
});
