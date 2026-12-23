import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('../config/firestore', () => ({ db: {} }));

import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import { today } from './format';
import type { Entry, Pickup } from './model';
import { toEntry, toLedger, toPerson, toWarehouse } from './read';
import { createRepo } from './repo';

const B = 'businesses/b1';
const day = today();
const raw = (path: string) => ({ ...readFake(path), id: path.split('/').at(-1)! });
const people = () => [...pathsFake(`${B}/workshops/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p), true)),
  ...pathsFake(`${B}/people/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p)))];
const warehouses = () => pathsFake(`${B}/warehouses/`).map((p) => toWarehouse(raw(p)));
const repo = () => createRepo({ bid: 'b1', me: { uid: 'u1', name: 'Rehan' }, kgPerMunn: 40, people: people(), warehouses: warehouses() });
const entry = (id: string): Entry => toEntry(raw(`${B}/entries/${id}`));
const lastEntry = () => entry(pathsFake(`${B}/entries/`).at(-1)!.split('/').at(-1)!);

/** Every running total of the business, to compare before a save and after its cancel. */
const totals = () => ({
  cash: readFake(B)?.cash, stock: warehouses().map((w) => w.stockKg),
  people: people().map(({ balance, advanceGiven, advanceUsed, wagesEarned, wagesSettled, sold, received }) => ({ balance, advanceGiven, advanceUsed, wagesEarned, wagesSettled, sold, received })),
});

beforeEach(() => {
  resetFake();
  seedFake(B, { name: 'Yard', cash: 1000, entryCount: 0, photoCount: 0 });
  seedFake(`${B}/warehouses/w1`, { name: 'Main', city: 'Lahore', stockKg: 4000, avgCostPerMunn: 300 });
  seedFake(`${B}/warehouses/w2`, { name: 'Second', city: 'Kasur', stockKg: 0, avgCostPerMunn: 0 });
  seedFake(`${B}/workshops/ali`, { name: 'Ali Workshop', city: 'Lahore', rate: 'Rs 350 per munn', balance: 50000, advanceGiven: 50000 });
  seedFake(`${B}/people/imran`, { name: 'Imran', type: 'Labourer', city: 'Lahore', rate: 'Rs 20 per munn' });
  seedFake(`${B}/people/bilal`, { name: 'Bilal', type: 'Labourer', city: 'Lahore', rate: 'Rs 20 per munn' });
  seedFake(`${B}/people/madina`, { name: 'Al-Madina', type: 'Buyer', city: 'Kasur' });
});

const stockIn = () => repo().saveStockIn({
  warehouseId: 'w1', day, labourerIds: ['imran', 'bilal'], pickups: [{ workshopId: 'ali', kg: 4000, rate: 350, photos: [] }],
  costs: [{ label: 'Loader rickshaw', amount: 500 }], slipPhotos: [], note: '',
});

describe('saves write the same records as the Android app', () => {
  it('stock in moves stock, bill, equal wages, cash and the average cost together', async () => {
    const id = await stockIn();
    expect(entry(id)).toMatchObject({ kind: 'StockIn', title: 'Stock in · 100 munn', detail: 'Lahore · 1 workshop · Imran, Bilal', amount: -35500, by: 'Rehan' });
    const [ali, imran] = people();
    expect(ali).toMatchObject({ balance: 15000, advanceUsed: 35000 });
    expect(imran).toMatchObject({ balance: 1000, wagesEarned: 1000 });
    expect(warehouses()[0]).toMatchObject({ stockKg: 8000, avgCostPerMunn: 325 });
    expect(readFake(B)).toMatchObject({ cash: 500, entryCount: 1 });
    expect(readFake(`${B}/months/${day.slice(0, 7)}`)).toEqual({ bought: 35000, boughtKg: 4000, wages: 2000, costs: 500, byCity: { Lahore: 4000 } });
    expect(readFake(`${B}/days/${day}`)).toEqual({ moneyOut: 500 });
    expect(readFake(`${B}/entries/${id}`)?.effects).toMatchObject({ lines: [`${B}/workshops/ali/lines/${id}_0`, `${B}/people/imran/lines/${id}_1`, `${B}/people/bilal/lines/${id}_2`] });
  });

  const buy = (pickup: Pickup) => repo().saveStockIn({ warehouseId: 'w1', day, labourerIds: [], pickups: [pickup], costs: [], slipPhotos: [], note: '' });
  const sawdust = { workshopId: '', kg: 4000, rate: 400, photos: [] };

  it('a cash purchase paid now takes the cash and owes nobody', async () => {
    const before = people();
    const id = await buy({ ...sawdust, seller: 'Akram', paidCash: true });
    expect(entry(id)).toMatchObject({ detail: 'Lahore · 1 cash purchase', amount: -40000, pickups: [{ seller: 'Akram', paidCash: true }] });
    // The same fields as the app writes: no empty workshop id.
    expect((readFake(`${B}/entries/${id}`)?.pickups as object[])[0]).toEqual({ kg: 4000, rate: 400, photos: [], seller: 'Akram', paidCash: true });
    expect(readFake(B)?.cash).toBe(1000 - 40000);
    expect(warehouses()[0]!.stockKg).toBe(8000);
    expect(people()).toEqual(before);
  });

  it('a cash seller paid later is saved once, and owed', async () => {
    await buy({ ...sawdust, seller: 'Akram' });
    await buy({ ...sawdust, seller: ' akram', paidPart: 10000 });
    const sellers = people().filter((p) => p.type === 'Other');
    expect(sellers).toMatchObject([{ name: 'Akram', city: 'Lahore', balance: 70000, advanceUsed: 0 }]);
    expect(readFake(B)?.cash).toBe(1000 - 10000);
    const lines = toLedger(sellers[0]!, pathsFake(`${B}/people/${sellers[0]!.id}/lines/`).map(raw).reverse());
    expect(lines).toMatchObject([{ detail: 'part paid in cash', change: 30000, paid: 10000, balanceAfter: 70000 }, { change: 40000, paid: 0, balanceAfter: 40000 }]);
    await expect(buy({ ...sawdust, seller: ' ' })).rejects.toThrow("Type the seller's name");
    await expect(buy({ ...sawdust, seller: 'Akram', paidPart: 40000 })).rejects.toThrow('less than the bill');
    // Ali Workshop is a workshop in this city: the money must not go to a second Ali.
    await expect(buy({ ...sawdust, seller: 'Ali Workshop' })).rejects.toThrow('already saved as a workshop');
  });

  it('cash given to a workshop leaves its advance alone, and cancelling gives it back', async () => {
    const before = totals();
    await buy({ ...sawdust, workshopId: 'ali', paidPart: 10000 });
    expect(people()[0]).toMatchObject({ balance: 20000, advanceUsed: 30000 });
    expect(readFake(B)?.cash).toBe(1000 - 10000);
    await repo().cancelEntry(lastEntry(), 'Wrong amount');
    expect(totals()).toEqual(before);
    await buy({ ...sawdust, workshopId: 'ali', paidCash: true });
    expect(people()[0]).toMatchObject({ balance: 50000, advanceUsed: 0 });
  });

  it('cancelling any entry puts every total back', async () => {
    const before = totals();
    await stockIn();
    await repo().cancelEntry(lastEntry(), 'Entered twice');
    await repo().sendTruck({ warehouseId: 'w1', number: 'les-1', driver: '', ownerId: null, kg: 400, drops: [{ buyerId: 'madina', kg: 400, rate: 500, receivedKg: null, paid: 0 }],
      loadingLabour: 100, rent: 1000, rentBy: 'Shared', otherCosts: [], slipPhotos: [], day });
    await repo().cancelEntry(lastEntry(), 'Wrong amount');
    await repo().savePayment({ personId: 'madina', moneyIn: true, amount: 700, method: 'Cash', isAdvance: false, photos: [], day });
    await repo().cancelEntry(lastEntry(), 'Other');
    expect(totals()).toEqual(before);
    expect(lastEntry().status).toBe('Cancelled');
    expect(pathsFake(`${B}/changes/`)).toHaveLength(3);
  });

  it('a truck sells to the buyer, takes stock out, and is marked delivered', async () => {
    const saved = await repo().sendTruck({ warehouseId: 'w1', number: ' les-4521 ', driver: 'Aslam', ownerId: null, kg: 2000,
      drops: [{ buyerId: 'madina', kg: 2000, rate: 520, receivedKg: null, paid: 0 }], loadingLabour: 500, rent: 3001, rentBy: 'Shared', otherCosts: [], slipPhotos: [], day });
    expect(saved.number).toBe('LES-4521');
    expect(people().at(-1)).toMatchObject({ balance: 26000, sold: 26000 });
    expect(warehouses()[0]!.stockKg).toBe(2000);
    expect(readFake(B)?.cash).toBe(1000 - 2000);
    expect(readFake(`${B}/months/${day.slice(0, 7)}`)).toMatchObject({ profit: 26000 - 15000 - 2000, topBuyers: { 'Al-Madina': 26000 } });
    await repo().markDelivered(saved.id);
    expect(lastEntry()).toMatchObject({ status: 'Done', detail: '50 munn to 1 buyer · delivered' });
    expect(readFake(`${B}/trucks/${saved.id}`)?.step).toBe('Delivered');
  });

  it('refuses more than the warehouse has', async () => {
    await expect(repo().moveStock('w1', 'w2', 9999, '', 0, [])).rejects.toMatchObject({ field: 'weight' });
    await expect(repo().moveStock('w1', 'w1', 10, '', 0, [])).rejects.toMatchObject({ field: 'toId' });
  });

  it('wages cut from advance settle without paying cash twice', async () => {
    await repo().savePayment({ personId: 'imran', moneyIn: false, amount: 600, method: 'Bank', isAdvance: true, photos: [], day });
    await stockIn();
    await repo().payWages('imran', 600, 400);
    expect(people()[1]).toMatchObject({ balance: 0, advanceGiven: 600, advanceUsed: 600, wagesEarned: 1000, wagesSettled: 1000 });
    await expect(repo().payWages('imran', 1, 0)).rejects.toMatchObject({ field: 'fromAdvance' });
  });

  it('an unpaid bill needs someone who is owed', async () => {
    const bill = { typeId: 'rent', amount: 900, warehouseId: 'w1', truckId: null, paidNow: false, photos: [], day };
    await expect(repo().saveExpense(bill, 'Rent', '')).rejects.toMatchObject({ field: 'paidToId' });
    await repo().saveExpense(bill, 'Rent', 'ali');
    expect(people()[0]!.balance).toBe(49100);
    expect(readFake(B)?.cash).toBe(1000);
  });

  it('a new workshop with an advance is one batch with its own ledger', async () => {
    const id = await repo().savePerson({ ...people()[0]!, id: '', name: 'Noor Saw Mill', phone: '' }, 0, 5000);
    const noor = toPerson(raw(`${B}/workshops/${id}`), true);
    expect(noor).toMatchObject({ balance: 5000, advanceGiven: 5000 });
    const lines = pathsFake(`${B}/workshops/${id}/lines/`).map(raw);
    expect(toLedger(noor, lines)).toMatchObject([{ title: 'Advance given · cash', balanceAfter: 5000, measure: 'AdvanceLeft' }]);
    await expect(repo().savePerson({ ...noor, id: '' })).rejects.toMatchObject({ field: 'name' });
  });

  it('renaming a city renames it for everyone in it', async () => {
    const city = { id: null, name: 'Lahore', hidden: false, workshops: 1, people: 2, warehouses: 1 };
    await repo().renameCity(city, 'Lahore Cantt', [city]);
    expect(people().filter((p) => p.city === 'Lahore Cantt')).toHaveLength(3);
    expect(warehouses()[0]!.city).toBe('Lahore Cantt');
  });
});
