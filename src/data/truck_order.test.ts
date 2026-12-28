import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import { today } from './format';
import { fromStock, type TruckDraft } from './postings';
import { entryIn } from './words';
import { toEntry, toPerson, toTruck, toWarehouse } from './read';
import { createRepo } from './repo';
import { paidDrops, truckMoney, truckTo } from './truck_money';
import type { Person } from './model';

vi.mock('firebase/firestore', async () => import('../test/fake_firestore'));
vi.mock('../config/firestore', () => ({ db: {} }));

/** The factory weighs a truck, the owner completes the order for a round amount, and opens it again. The phone app has the same test (TruckOrderTest.kt). */
const B = 'businesses/b1';
const raw = (path: string) => ({ ...readFake(path)!, id: path.split('/').at(-1)! });
const people = (): Person[] => [...pathsFake(`${B}/people/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p))), ...pathsFake(`${B}/workshops/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p), true))];
const warehouses = () => pathsFake(`${B}/warehouses/`).map((p) => toWarehouse(raw(p)));
const repo = () => createRepo({ bid: 'b1', businessName: 'Yard', me: { uid: 'u1', name: 'Rehan' }, kgPerMunn: 40, insideRate: 0, people: people(), warehouses: warehouses() });
const who = (id: string) => people().find((p) => p.id === id)!;
const trucks = () => pathsFake(`${B}/trucks/`).map((p) => toTruck(raw(p))).reverse();
const truck = (id: string) => trucks().find((t) => t.id === id)!;
const paid = (id: string) => paidDrops(trucks(), (buyer) => who(buyer).balance).get(id);
const entries = (kind: string) => pathsFake(`${B}/entries/`).map((p) => toEntry(raw(p))).filter((e) => e.kind === kind && e.status !== 'Cancelled');
const cash = () => Number(readFake(B)?.cash);
const pay = (amount: number) => repo().savePayment({ personId: 'sharif', moneyIn: true, amount, method: 'Cash', isAdvance: false, photos: [], day: today() });
const draft = (kg = 13903, given = 0, straight = true): TruckDraft & { id?: string } => ({
  ...fromStock, warehouseId: straight ? '' : 'w1', number: '', driver: '', ownerId: null, kg, drops: [{ buyerId: 'sharif', kg, rate: 582, receivedKg: null, paid: given, less: 0 }], loadingLabour: 0, rent: 0, rentBy: 'Me',
  otherCosts: [], slipPhotos: [], day: today(), pickups: straight ? [{ workshopId: 'ali', kg, rate: 480, photos: [] }] : [],
});
const send = async (kg?: number, given?: number, straight?: boolean) => (await repo().sendTruck(draft(kg, given, straight))).truck;

describe('an order after it was sent', () => {
  beforeEach(() => {
    resetFake();
    seedFake(B, { name: 'Yard', cash: 1000 });
    seedFake(`${B}/people/sharif`, { name: 'Sharif', type: 'Buyer', balance: 0 });
    seedFake(`${B}/people/madina`, { name: 'Al-Madina', type: 'Buyer', balance: 0 });
    seedFake(`${B}/workshops/ali`, { name: 'Ali Workshop', rate: 'Rs 480 per munn', balance: 0 });
    seedFake(`${B}/warehouses/w1`, { name: 'Main', cityId: 'lhr', stockKg: 4000, avgCostPerMunn: 300, active: true });
  });

  it('the buyer pays for what the factory weighed', async () => {
    const { id } = await send();
    const bought = who('ali').balance;
    const before = truckMoney(truck(id)).profit;
    expect(who('sharif').balance).toBe(202289);
    await repo().saveFactoryWeight(id, [{ kg: 13783, byFactory: true }]);
    expect([truckMoney(truck(id)).sale, who('sharif').balance, truck(id).kg, truck(id).step]).toEqual([200543, 200543, 13903, 'Delivered']);
    expect(truckMoney(truck(id)).profit).toBe(before - 1746);
    expect(who('ali').balance).toBe(bought);
    await repo().saveFactoryWeight(id, [{ kg: 14000, byFactory: true }]);
    expect(who('sharif').balance).toBe(203700);
    await repo().saveFactoryWeight(id, [{ kg: 14000, byFactory: false }]);
    expect(who('sharif').balance).toBe(202289);
    expect(entries('Truck')).toHaveLength(1);
  });

  it('out of a warehouse the stock stays', async () => {
    const { id } = await send(400, 0, false);
    await repo().saveFactoryWeight(id, [{ kg: 380, byFactory: true }]);
    expect([warehouses()[0]!.stockKg, who('sharif').balance]).toEqual([3600, 5529]);
    await repo().completeTruck(id, [5500], 'Cash');
    expect([warehouses()[0]!.stockKg, warehouses()[0]!.avgCostPerMunn, who('sharif').balance]).toEqual([3600, 300, 0]);
  });

  it('what he paid above the new bill is his advance', async () => {
    const { id } = await send(13903, 202289);
    const had = cash();
    await repo().saveFactoryWeight(id, [{ kg: 13783, byFactory: true }]);
    expect([who('sharif').balance, cash(), paid(id)]).toEqual([-1746, had, [200543]]);
  });

  it('is completed for a round amount, cannot be changed then, and opens again', async () => {
    const { id } = await send();
    await repo().saveFactoryWeight(id, [{ kg: 13783, byFactory: true }]);
    await pay(150000);
    const before = truckMoney(truck(id)).profit;
    const had = cash();
    await expect(repo().completeTruck(id, [140000], 'Cash')).rejects.toThrow('Rs 150,000 is already received.');
    await expect(repo().completeTruck(id, [200600], 'Cash')).rejects.toThrow('It cannot be more than the bill.');
    await repo().completeTruck(id, [200000], 'Cash');
    expect([truckMoney(truck(id)).sale, truck(id).drops[0]!.less, truckMoney(truck(id)).profit]).toEqual([200000, 543, before - 543]);
    expect([who('sharif').balance, cash(), paid(id)]).toEqual([0, had + 50000, [200000]]);

    const closed = 'This order is completed. Reopen it first.';
    await expect(repo().sendTruck({ ...draft(), id })).rejects.toThrow(closed);
    await expect(repo().saveFactoryWeight(id, [{ kg: 1, byFactory: true }])).rejects.toThrow(closed);
    for (const kind of ['Truck', 'StockIn']) await expect(repo().cancelEntry(entries(kind)[0]!, 'Wrong')).rejects.toThrow(closed);
    const taken = entries('MoneyIn').find((e) => e.amount === 50000)!;
    await expect(repo().cancelEntry(taken, 'Wrong')).rejects.toThrow('This money is in the completed order');
    await expect(repo().savePayment({ personId: 'sharif', moneyIn: true, amount: 1, method: 'Cash', isAdvance: false, photos: [], day: today(), changes: taken.id })).rejects.toThrow('This money is in the completed order');

    await repo().reopenTruck(id);
    expect([who('sharif').balance, cash(), truck(id).completed]).toEqual([543, had + 50000, null]);
    await repo().completeTruck(id, [200543], 'Bank');
    expect([who('sharif').balance, cash()]).toEqual([0, had + 50000]);
  });

  it('leaves what is owed on the other trucks', async () => {
    const old = await send();
    const next = await send();
    await repo().completeTruck(next.id, [202000], 'Cash');
    expect([who('sharif').balance, paid(old.id), paid(next.id)]).toEqual([202289, [0], [202000]]);
  });

  it('is called by its buyers, also when it was saved as "Truck"', async () => {
    const sent = await send();
    const byId = new Map(people().map((p) => [p.id, p]));
    expect([truckTo(sent, byId), entries('Truck')[0]!.title]).toEqual(['Sharif #1', 'Sharif #1']);
    expect(truckTo({ ...sent, drops: [...sent.drops, { ...sent.drops[0]!, buyerId: 'madina' }] }, byId)).toBe('Sharif #1 +1');
    const saved = entryIn({ ...entries('Truck')[0]!, title: 'Truck LES-4521', detail: '10 munn to 1 buyer · on road' }, { people: byId, warehouses: [], t: (s) => s });
    expect([saved.title, saved.detail]).toEqual(['Sharif', 'LES-4521 · 10 munn to 1 buyer · on road']);
  });
});
