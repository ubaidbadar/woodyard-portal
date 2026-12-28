import { expect, it, vi } from 'vitest';
import type { Truck } from '../../data/model';
import { oldRows, payingOf, payProblem, soldDrop, spareKg } from './truck_rows';
import { loadedRows } from './stock_rows';
import { inUnit } from './weights';
import { weightKg } from '../shared/fields';

vi.mock('../../config/firestore', () => ({ db: {} }));

const truck = (kg: number, sold: number) => ({ kg, warehouseId: 'w', day: '2026-12-25', number: 'LES-1', driver: '', ownerId: null, loadingLabour: 0, rent: 0, rentBy: 'Me', otherCosts: [], collectCost: 0, insideRate: 0, pickups: [],
  drops: [{ buyerId: 'b', kg: sold, rate: 750, receivedKg: sold, paid: 0, less: 0 }] }) as unknown as Truck;
/** Opened on "Edit truck" and saved without touching a weight. */
const again = (old: Truck) => {
  const [row] = loadedRows(old.kg, []);
  const kg = weightKg({ ...row!, unit: 'Kg' });
  return { kg, drops: oldRows(old).map((buyer) => soldDrop(buyer, kg - spareKg(old), 0, old)) };
};

it('changing only the driver leaves every weight of the truck as it was', () => {
  for (const [kg, sold] of [[1001, 980], [1001.5, 980.25], [12345.125, 12000.375], [980, 980]] as const) expect(again(truck(kg, sold))).toEqual({ kg, drops: truck(kg, sold).drops });
  for (let kg = 41; kg < 3000; kg += 0.5) expect(again(truck(kg, 40)).kg).toBe(kg);
});

it('a buyer gives nothing, an advance or all of it, and it opens as it was saved', () => {
  // 10 munn at Rs 750.
  const paid = (amount: number) => { const old = truck(400, 400); old.drops[0]!.paid = amount; return old; };
  for (const amount of [0, 3000, 7500]) expect(again(paid(amount)).drops[0]!.paid).toBe(amount);
  expect([0, 3000, 7500].map((amount) => payingOf(paid(amount).drops[0]).pay)).toEqual(['None', 'Part', 'Full']);
  // All of it stays all of it when the weight is corrected.
  const [row] = oldRows(paid(7500));
  expect(soldDrop(row!, 800, 0, paid(7500)).paid).toBe(15_000);
  expect((['', '3000', '7500'] as const).map((part) => payProblem({ pay: 'Part', part }, 7500))).toEqual(['Type how much the buyer gave', false, 'It must be less than the bill']);
});

it('going through the weight tabs and back leaves the weight as it was', () => {
  for (let kg = 0.5; kg < 3000; kg += 0.5) {
    const row = inUnit(inUnit(inUnit({ id: 'a', munn: '', kg: String(kg) }, 'Kg', 'Munn'), 'Munn', 'Mixed'), 'Mixed', 'Kg');
    expect(Number(row.kg.replace(/,/g, ''))).toBe(kg);
  }
});
