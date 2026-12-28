import { describe, expect, it } from 'vitest';
import { pickupBill, sum, type Pickup } from './model';
import { fromStock } from './postings';
import { isPriced, readyPart, splitBy, truckMoney, type TruckFigures } from './truck_money';

const pick = (munn: number, rate: number, partnerId?: string): Pickup => ({ workshopId: 'w', kg: munn * 40, rate, photos: [], ...(partnerId && { partnerId }) });
const truck = (part: Partial<TruckFigures> & { sell: number; less?: number }): TruckFigures => {
  const pickups = part.pickups ?? [pick(60, 400, 'usman'), pick(40, 400)];
  const kg = sum(pickups, (p) => p.kg);
  return { ...fromStock, warehouseId: '', kg, pickups, avgCostPerMunn: 0, loadingLabour: 0, rent: 4000, rentBy: 'Me', otherCosts: [], collectCost: 3000, insideRate: 550, supplyPartnerId: 'kamran', supplyShare: 50, parts: [], drops: [{ buyerId: 'b', kg, rate: part.sell, receivedKg: null, paid: 0, less: part.less ?? 0 }], ...part };
};
/** You, the collecting partner, the supply partner. */
const parts = (t: TruckFigures) => { const { profit, shares } = truckMoney(t); return [profit, ...['Collect', 'Supply'].map((role) => sum(shares.filter((s) => s.role === role), (s) => s.amount))]; };

describe('who gets what of a truck', () => {
  it('says no profit while a rate is missing, or before there is a buyer', () => {
    expect(isPriced(truck({ sell: 750 }))).toBe(true);
    expect(isPriced(truck({ sell: 0 }))).toBe(false);
    expect(isPriced(truck({ sell: 750, pickups: [pick(100, 0)] }))).toBe(false);
    expect(isPriced(truck({ sell: 750, drops: [] }))).toBe(false);
  });

  it('as agreed: the normal truck, a buyer who pays less, a sale too low, and sawdust bought too high', () => {
    expect(parts(truck({ sell: 750 }))).toEqual([16400, 3600, 8000]);
    expect(parts(truck({ sell: 750, less: 5000 }))).toEqual([13900, 3600, 5500]);
    expect(parts(truck({ sell: 580 }))).toEqual([7400, 3600, 0]);
    expect(parts(truck({ sell: 750, pickups: [pick(100, 560, 'usman')] }))).toEqual([4000, 0, 8000]);
  });

  it('all yours without partners, and half to one of them when only he shares', () => {
    expect(parts(truck({ sell: 750, pickups: [pick(100, 400)], supplyPartnerId: null }))).toEqual([28000, 0, 0]);
    expect(parts(truck({ sell: 750, pickups: [pick(100, 400)] }))).toEqual([20000, 0, 8000]);
  });

  it('never loses or makes a rupee, whatever is typed', () => {
    // The same numbers every time.
    let seed = 7;
    const any = (from: number, to: number) => { seed = (seed * 16807) % 2147483647; return from + (seed % (to - from + 1)); };
    for (let i = 0; i < 20000; i++) {
      const pickups = Array.from({ length: any(1, 6) }, () => ({ ...pick(0, any(200, 700), [undefined, 'usman', 'bilal'][any(0, 2)]), kg: any(1, 900000) / 100 }));
      const t = truck({ pickups, sell: any(400, 1100), less: any(0, 3) ? 0 : any(0, 500), insideRate: any(300, 800), collectCost: any(0, 9000), rent: any(0, 30000), rentBy: (['Me', 'Buyer', 'Shared'] as const)[any(0, 2)], supplyPartnerId: any(0, 1) ? 'kamran' : null, supplyShare: any(1, 100) });
      const m = truckMoney(t);
      const cash = m.sale - sum(t.pickups, pickupBill) - m.costs;
      if (m.profit + m.shared !== cash || (m.partners && m.collectProfit + m.supply !== cash) || m.shares.some((s) => s.amount < 0 || !Number.isInteger(s.amount))) throw new Error(JSON.stringify(t));
      for (const s of m.shares) {
        // Paid in parts, his share comes to the same, and never goes back.
        let before = 0;
        for (let paid = 0; paid < m.sale; paid += any(1, Math.max(1, m.sale))) { const now = readyPart(s.amount, paid, m.sale); if (now < before || now > s.amount) throw new Error('part'); before = now; }
        if (readyPart(s.amount, m.sale, m.sale) !== s.amount) throw new Error('whole');
      }
    }
  });

  it('a cost divided by weight adds up', () => {
    expect(splitBy(3000, [2400, 1600])).toEqual([1800, 1200]);
    expect(splitBy(100, [1, 1, 1])).toEqual([33, 34, 33]);
    expect(splitBy(0, [5])).toEqual([0]);
  });
});
