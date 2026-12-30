import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import { today } from './format';
import { fromStock, type TruckDraft } from './postings';
import { seenFrom, toEntry, toLot, toPerson, toTruck, toWarehouse } from './read';
import { createRepo } from './repo';
import { allBack, isOff, truckBill, truckMoney, truckTo } from './truck_money';
import { missingNumbers, nextNumber, numbered } from './truck_numbers';
import type { Person, Truck } from './model';

vi.mock('firebase/firestore', async () => import('../test/fake_firestore'));
vi.mock('../config/firestore', () => ({ db: {} }));

/** Your own stock and workshops on one truck, a truck that comes back, and which of a buyer's trucks it is. The phone app has the same cases (TruckReturnTest.kt). */
const B = 'businesses/b1';
const raw = (path: string) => ({ ...readFake(path)!, id: path.split('/').at(-1)! });
const top = (name: string) => pathsFake(`${B}/${name}/`).filter((p) => p.split('/').length === 4);
const people = (): Person[] => [...top('people').map((p) => toPerson(raw(p))), ...top('workshops').map((p) => toPerson(raw(p), true))];
const warehouses = () => top('warehouses').map((p) => toWarehouse(raw(p)));
const repo = () => createRepo({ bid: 'b1', businessName: 'Yard', me: { uid: 'u1', name: 'Rehan' }, kgPerMunn: 40, insideRate: 0, people: people(), warehouses: warehouses() });
const who = (id: string) => people().find((p) => p.id === id)!;
const yard = () => warehouses()[0]!;
const value = () => (yard().stockKg / 40) * yard().avgCostPerMunn;
const cash = () => Number(readFake(B)?.cash);
const truck = (id: string) => toTruck(raw(`${B}/trucks/${id}`));
const live = (id: string) => top('entries').map((p) => toEntry(raw(p))).filter((e) => e.refId === id && e.status !== 'Cancelled');
const profit = (t: Truck) => truckMoney(t).profit;
const all = 7005;

/** 100 munn out of the warehouse, 50 munn 5 kg from Ali and 25 munn from Noor, all to Sharif for Rs 600. */
const draft = (paid = 0, partnerId?: string): TruckDraft => ({
  ...fromStock, warehouseId: 'w1', number: 'LES-4521', driver: '', ownerId: null, kg: all, drops: [{ buyerId: 'sharif', kg: all, rate: 600, receivedKg: null, paid, less: 0 }],
  loadingLabour: 0, rent: 5000, rentBy: 'Me', otherCosts: [], slipPhotos: [], day: today(),
  pickups: [{ workshopId: 'ali', kg: 2005, rate: 550, photos: [], ...(partnerId && { partnerId, partnerShare: 40 }) }, { workshopId: 'noor', kg: 1000, rate: 490, photos: [] }],
  collectCost: 1500, insideRate: partnerId ? 590 : 0,
});
const send = async (d = draft()) => (await repo().sendTruck(d)).truck;
const back = (id: string, kg: number, rent = 3000) => repo().returnTruck(id, [kg], rent, 'w1');
/** Everything in the warehouse, to Sharif. */
const rest = (rate: number): TruckDraft => { const kg = yard().stockKg; return { ...draft(), pickups: [], collectCost: 0, kg, drops: [{ buyerId: 'sharif', kg, rate, receivedKg: null, paid: 0, less: 0 }] }; };

beforeEach(() => {
  resetFake();
  seedFake(B, { name: 'Yard', cash: 1000 });
  seedFake(`${B}/people/sharif`, { name: 'Sharif', type: 'Buyer', balance: 5000 });
  seedFake(`${B}/people/usman`, { name: 'Usman', type: 'Partner', partnerRole: 'Collect', sharePercent: 40, balance: 0 });
  seedFake(`${B}/workshops/ali`, { name: 'Ali Workshop', rate: 'Rs 550 per munn', balance: 50000, advanceGiven: 50000 });
  seedFake(`${B}/workshops/noor`, { name: 'Noor', rate: 'Rs 490 per munn', balance: 0 });
  seedFake(`${B}/warehouses/w1`, { name: 'Main', cityId: 'lhr', stockKg: 12000, avgCostPerMunn: 520, active: true });
});

describe('a truck of your own stock and of workshops', () => {
  it('takes only your own part out of the warehouse', async () => {
    const sent = await send();
    expect([yard().stockKg, who('ali').balance, who('noor').balance]).toEqual([8000, 50000 - 27569, -12250]);
    const money = truckMoney(sent);
    expect([money.sale, money.sawdust, money.profit]).toEqual([105075, 52000 + 27569 + 12250, 105075 - 91819 - 6500]);
    // The sale and the purchase; cancelled together everything is as before.
    expect(live(sent.id).map((e) => e.kind).sort()).toEqual(['StockIn', 'Truck']);
    expect(seenFrom(live(sent.id).find((e) => e.kind === 'Truck')!, 'w1').weightKg).toBe(-4000);
    await repo().cancelEntry(live(sent.id)[0]!, 'Wrong');
    expect([yard().stockKg, who('ali').balance, live(sent.id)]).toEqual([12000, 50000, []]);
  });

  it('cannot take more than there is', async () => {
    const kg = 12100 + 3005;
    await expect(send({ ...draft(), kg, drops: [{ ...draft().drops[0]!, kg }] })).rejects.toThrow('Only 300 munn');
  });
});

describe('a truck that came back', () => {
  it('with all of it: my stock again, the workshops keep their bills, and what he gave is his advance', async () => {
    const worth = value();
    const sent = await send(draft(20000));
    const [ali, stock, had] = [who('ali').balance, yard().stockKg, cash()];
    await back(sent.id, all);
    const t = truck(sent.id);
    const money = truckMoney(t);
    expect([allBack(t), truckBill(t), money.sawdust, money.profit]).toEqual([true, 0, 0, -9500]);
    expect([who('sharif').balance, who('ali').balance, yard().stockKg, cash()]).toEqual([5000 - 20000, ali, stock + all, had - 3000]);
    expect(Math.abs(value() - (worth + 27569 + 12250))).toBeLessThan(100);
    expect(live(sent.id).find((e) => e.returned)!.title).toBe('Returned from Sharif #1');
    // Nothing of it is changed any more.
    await expect(repo().sendTruck({ ...draft(), id: sent.id })).rejects.toThrow('This truck came back.');
    await expect(back(sent.id, 10)).rejects.toThrow('This truck came back.');
    await expect(repo().completeTruck(sent.id, [0], 'Cash')).rejects.toThrow('All of it came back.');
  });

  it('with some of it, and the rest is completed', async () => {
    const sent = await send(draft(20000));
    const cost = truckMoney(sent).sawdust;
    const stock = yard().stockKg;
    await expect(back(sent.id, all + 1)).rejects.toThrow('It is more than you sent.');
    await back(sent.id, 3005);
    const money = truckMoney(truck(sent.id));
    expect([truckBill(truck(sent.id)), who('sharif').balance, yard().stockKg]).toEqual([60000, 45000, stock + 3005]);
    expect(Math.abs(money.sawdust - (cost - Math.round((cost * 3005) / all)))).toBeLessThanOrEqual(2);
    expect(money.profit).toBe(60000 - money.sawdust - 9500);
    await repo().completeTruck(sent.id, [59000], 'Cash');
    expect([truckMoney(truck(sent.id)).sale, yard().stockKg, live(sent.id).filter((e) => e.returned).length]).toEqual([59000, stock + 3005, 1]);
  });

  it('is out again when the return is cancelled, unless the sawdust left since', async () => {
    const sent = await send();
    const now = () => [who('sharif').balance, cash(), yard().stockKg, profit(truck(sent.id)), truck(sent.id).returned];
    const before = now();
    const undo = () => repo().cancelEntry(live(sent.id).find((e) => e.returned)!, 'Wrong');
    await back(sent.id, all);
    await undo();
    expect(now()).toEqual(before);
    await back(sent.id, all);
    await send(rest(600));
    await expect(undo()).rejects.toThrow('already left Main');
  });

  it('stays shared when it was bought in partnership', async () => {
    const sent = await send(draft(0, 'usman'));
    expect(who('usman').balance).toBeGreaterThan(0);
    await back(sent.id, all);
    expect(who('usman').balance).toBe(0);
    const lot = top('lots').map((p) => toLot(raw(p))).find((l) => l.partnerId === 'usman')!;
    expect([lot.kg, lot.cost, lot.percent]).toEqual([2005, 27569, 40]);
    await send({ ...rest(700), rent: 0 });
    expect(Math.abs(who('usman').balance - Math.floor(((Math.round((2005 / 40) * 700) - 27569) * 40) / 100))).toBeLessThanOrEqual(1);
  });

  it('is all mine when the buyer cancelled, and stands with the cancelled ones', async () => {
    const sent = await send(draft(20000));
    const [ali, stock] = [who('ali').balance, yard().stockKg];
    await repo().returnTruck(sent.id, [all], 0, 'w1', true);
    const t = truck(sent.id);
    expect([isOff(t), t.cancelled, t.returned!.byBuyer, truckBill(t)]).toEqual([true, false, true, 0]);
    // What was bought for it stays bought, and his money is his advance.
    expect([yard().stockKg, who('ali').balance, who('sharif').balance]).toEqual([stock + all, ali, 5000 - 20000]);
    // A wrong entry is another thing: then the workshops do not have it either.
    const wrong = await send();
    const before = who('ali').balance;
    await repo().cancelEntry(live(wrong.id).find((e) => e.kind === 'Truck')!, 'Wrong');
    expect([isOff(truck(wrong.id)), who('ali').balance]).toEqual([true, before + 27569]);
  });

  it('leaves money he paid later with him', async () => {
    const sent = await send();
    await repo().savePayment({ personId: 'sharif', moneyIn: true, amount: 30000, method: 'Cash', isAdvance: false, photos: [], day: today() });
    await back(sent.id, all, 0);
    expect(who('sharif').balance).toBe(5000 - 30000);
  });
});

describe('the number of a truck', () => {
  it('is its own for ever', async () => {
    const [first, second] = [await send(), await send()];
    expect([first.serial, second.serial, truckTo(second, new Map([['sharif', who('sharif')]]))]).toEqual([1, 2, 'Sharif #2']);
    // Changed, it stays the same truck; cancelled, its number is not used again.
    expect((await send({ ...draft(), id: first.id })).serial).toBe(1);
    await repo().cancelEntry(live(second.id)[0]!, 'Wrong');
    expect([(await send()).serial, who('sharif').trucks]).toEqual([3, 3]);
  });

  it('is given to older trucks from the oldest on, and never to two', () => {
    const t = (id: string, day: number, serial = 0, buyerId = 'a') => ({ id, day: `2026-01-0${day}`, serial, soldTo: null, drops: [{ buyerId }] }) as unknown as Truck;
    // Newest saved first.
    expect(missingNumbers([t('z', 5), t('b', 4, 0, 'b'), t('y', 3), t('x', 1)])).toEqual(new Map([['x', 1], ['y', 2], ['z', 3], ['b', 1]]));
    // Both phones gave 4: the later one is the next.
    const both = [t('late', 9, 4), t('early', 9, 4), t('old', 1, 3)];
    expect(missingNumbers(both)).toEqual(new Map([['late', 5]]));
    expect([nextNumber(both, 'a', 4), missingNumbers(numbered(both)).size]).toEqual([6, 0]);
  });
});

describe('a truck that is saved again', () => {
  /** 100 munn go at Rs 520 of the 300 there; then 100 munn come at Rs 600. */
  const later = async () => {
    const sent = await send({ ...rest(700), kg: 4000, drops: [{ buyerId: 'sharif', kg: 4000, rate: 700, receivedKg: null, paid: 0, less: 0 }] });
    await repo().saveStockIn({ warehouseId: 'w1', day: today(), labourerIds: [], pickups: [{ workshopId: 'ali', kg: 4000, rate: 600, photos: [] }], costs: [], slipPhotos: [], note: '' });
    return sent.id;
  };

  it('leaves the cost of what stayed as it was', async () => {
    const id = await later();
    const before = value();
    await repo().saveFactoryWeight(id, [{ kg: 3900, byFactory: true }]);
    expect(value()).toBeCloseTo(before, 0);
    await repo().completeTruck(id, [68000], 'Cash');
    await repo().reopenTruck(id);
    expect(value()).toBeCloseTo(before, 0);
    const now = truck(id);
    await repo().sendTruck({ ...rest(710), id, kg: 4000, drops: [{ ...now.drops[0]!, receivedKg: null, rate: 710 }] });
    expect(value()).toBeCloseTo(before, 0);
  });

  it('also when what it was filled from was cancelled since', async () => {
    const { id } = await send(rest(700));
    seedFake(`${B}/warehouses/w1`, { ...readFake(`${B}/warehouses/w1`), stockKg: -4000 });
    await repo().saveFactoryWeight(id, [{ kg: 11900, byFactory: true }]);
    expect(truck(id).drops[0]!.receivedKg).toBe(11900);
    expect(yard().stockKg).toBe(-4000);
  });
});
