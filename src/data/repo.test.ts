import { beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('firebase/firestore', () => import('../test/fake_firestore'));
vi.mock('../config/firestore', () => ({ db: {} }));

import { pathsFake, readFake, resetFake, seedFake } from '../test/fake_firestore';
import { convertCities } from './convert';
import { today } from './format';
import { blankPerson, type Entry, type Pickup } from './model';
import { owners } from './lots';
import { fromStock, mayChange, newRates, paymentOf, type StockInDraft } from './postings';
import { mineAndShared, partOf, pickupsOf, stockCost, wageIn, whoseIs } from './stock_cost';
import { ONLY_MINE, paidDrops, paidOf, partnerRows, sharedWith, truckMoney, waitingFor } from './truck_money';
import { toCity, toEntry, toLedger, toLot, toPerson, toTruck, toWarehouse } from './read';
import { inCities } from './lists';
import { createRepo } from './repo';
import { cityList, cityNames, entryIn, placePerson, placeWarehouse } from './words';

const B = 'businesses/b1';
const day = today();
const raw = (path: string) => ({ ...readFake(path), id: path.split('/').at(-1)! });
const cities = () => cityNames(pathsFake(`${B}/cities/`).map((p) => toCity(raw(p))));
const people = () => [...pathsFake(`${B}/workshops/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p), true)),
  ...pathsFake(`${B}/people/`).filter((p) => p.split('/').length === 4).map((p) => toPerson(raw(p)))].map((p) => placePerson(p, cities(), false));
const warehouses = () => pathsFake(`${B}/warehouses/`).map((p) => placeWarehouse(toWarehouse(raw(p)), cities(), false));
const repo = () => createRepo({ bid: 'b1', businessName: 'Collecting', me: { uid: 'u1', name: 'Rehan' }, kgPerMunn: 40, insideRate: Number(readFake(B)?.insideRate ?? 0), people: people(), warehouses: warehouses() });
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
  seedFake(`${B}/cities/lhr`, { name: 'Lahore', urdu: 'لاہور', nameLower: 'lahore', hidden: false });
  seedFake(`${B}/cities/ksr`, { name: 'Kasur', urdu: '', nameLower: 'kasur', hidden: false });
  seedFake(`${B}/warehouses/w1`, { name: 'Main', cityId: 'lhr', stockKg: 4000, avgCostPerMunn: 300 });
  seedFake(`${B}/warehouses/w2`, { name: 'Second', cityId: 'ksr', stockKg: 0, avgCostPerMunn: 0 });
  seedFake(`${B}/workshops/ali`, { name: 'Ali Workshop', cityId: 'lhr', rate: 'Rs 350 per munn', balance: 50000, advanceGiven: 50000 });
  seedFake(`${B}/people/imran`, { name: 'Imran', type: 'Labourer', cityId: 'lhr', rate: 'Rs 20 per munn' });
  seedFake(`${B}/people/bilal`, { name: 'Bilal', type: 'Labourer', cityId: 'lhr', rate: 'Rs 20 per munn' });
  seedFake(`${B}/people/madina`, { name: 'Al-Madina', type: 'Buyer', cityId: 'ksr' });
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
    expect(warehouses()[0]).toMatchObject({ stockKg: 8000, avgCostPerMunn: 337.5 });
    expect(readFake(B)).toMatchObject({ cash: 500, entryCount: 1 });
    expect(readFake(`${B}/months/${day.slice(0, 7)}`)).toEqual({ bought: 35000, boughtKg: 4000, wages: 2000, costs: 500, byCity: { lhr: 4000 } });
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

  it('changing an advance counts it once, and the ledger shows only the right one', async () => {
    const before = totals();
    const wrong = { personId: 'ali', moneyIn: false, amount: 75000, method: 'Cash' as const, isAdvance: true, photos: ['a'], day };
    await repo().savePayment(wrong);
    const old = lastEntry();
    expect(paymentOf(old)).toEqual({ ...wrong, changes: old.id });
    await repo().savePayment({ ...paymentOf(old), amount: 7500, method: 'Bank' });
    expect(entry(old.id).status).toBe('Cancelled');
    expect(lastEntry()).toMatchObject({ kind: 'Advance', amount: -7500, method: 'Bank', photos: ['a'], status: 'Done' });
    const lines = pathsFake(`${B}/workshops/ali/lines/`).map((path) => ({ id: path, ...readFake(path) }));
    expect(toLedger(people()[0]!, lines).map((l) => l.change)).toEqual([7500]);
    await expect(repo().savePayment({ ...paymentOf(old), amount: 1 })).rejects.toThrow('This entry was cancelled.');
    await repo().cancelEntry(lastEntry(), 'Wrong amount');
    expect(totals()).toEqual(before);
  });

  it('cancelling any entry puts every total back', async () => {
    const before = totals();
    await stockIn();
    await repo().cancelEntry(lastEntry(), 'Entered twice');
    await repo().sendTruck({ warehouseId: 'w1', number: 'les-1', driver: '', ownerId: null, kg: 400, drops: [{ buyerId: 'madina', kg: 400, rate: 500, receivedKg: null, paid: 0, less: 0 }],
      loadingLabour: 100, rent: 1000, rentBy: 'Shared', otherCosts: [], slipPhotos: [], day, ...fromStock });
    await repo().cancelEntry(lastEntry(), 'Wrong amount');
    await repo().savePayment({ personId: 'madina', moneyIn: true, amount: 700, method: 'Cash', isAdvance: false, photos: [], day });
    await repo().cancelEntry(lastEntry(), 'Other');
    expect(totals()).toEqual(before);
    expect(lastEntry().status).toBe('Cancelled');
    expect(pathsFake(`${B}/changes/`)).toHaveLength(3);
  });

  it('a truck sells to the buyer, takes stock out, and is marked delivered', async () => {
    const { truck: saved } = await repo().sendTruck({ warehouseId: 'w1', number: ' les-4521 ', driver: 'Aslam', ownerId: null, kg: 2000,
      drops: [{ buyerId: 'madina', kg: 2000, rate: 520, receivedKg: null, paid: 0, less: 0 }], loadingLabour: 500, rent: 3001, rentBy: 'Shared', otherCosts: [], slipPhotos: [], day, ...fromStock });
    expect(saved.number).toBe('LES-4521');
    expect(people().at(-1)).toMatchObject({ balance: 26000, sold: 26000 });
    expect(warehouses()[0]!.stockKg).toBe(2000);
    expect(readFake(B)?.cash).toBe(1000 - 2000);
    expect(readFake(`${B}/months/${day.slice(0, 7)}`)).toMatchObject({ profit: 26000 - 15000 - 2000, topBuyers: { 'Al-Madina': 26000 } });
    await repo().markDelivered(saved.id);
    expect(lastEntry()).toMatchObject({ status: 'Done', detail: 'LES-4521 · 50 munn to 1 buyer · delivered' });
    expect(readFake(`${B}/trucks/${saved.id}`)?.step).toBe('Delivered');
  });

  it('changing a truck counts nothing twice, and keeps its new rate with the entry', async () => {
    const draft = { warehouseId: 'w1', number: 'LES-1', driver: '', ownerId: null, kg: 2000, drops: [{ buyerId: 'madina', kg: 2000, rate: 520, receivedKg: null, paid: 0, less: 0 }],
      loadingLabour: 500, rent: 0, rentBy: 'Me' as const, otherCosts: [], slipPhotos: [], day, ...fromStock };
    const { truck } = await repo().sendTruck(draft);
    const { entryId } = await repo().sendTruck({ ...draft, id: truck.id, kg: 1000, drops: [{ ...draft.drops[0]!, kg: 1000, rate: 530 }], otherCosts: [{ label: 'Tea', amount: 100 }] });
    expect(people().at(-1)).toMatchObject({ balance: 13250, sold: 13250, rate: 'Rs 530 per munn' });
    expect(warehouses()[0]!.stockKg).toBe(3000);
    expect(readFake(B)?.cash).toBe(1000 - 600);
    expect(readFake(`${B}/months/${day.slice(0, 7)}`)).toMatchObject({ sales: 13250, soldKg: 1000, trucks: 1 });
    expect(pathsFake(`${B}/trucks/`)).toHaveLength(1);
    expect(pathsFake(`${B}/people/madina/rates/`).map((path) => readFake(path))).toContainEqual(expect.objectContaining({ to: 530, entryId }));
  });

  it('what the buyer gives with the truck is cash, and only the rest is owed', async () => {
    seedFake(`${B}/people/sharif`, { name: 'Sharif', type: 'Buyer', balance: 0 });
    const cash = () => readFake(B)?.cash;
    const who = (id: string) => people().find((p) => p.id === id)!;
    const drop = (buyerId: string, paid: number) => ({ buyerId, kg: 400, rate: 500, receivedKg: null, paid, less: 0 });
    const send = (paid: [number, number], id?: string, number = '') => repo().sendTruck({ id, warehouseId: 'w1', number, driver: '', ownerId: null, kg: 800, drops: [drop('madina', paid[0]), drop('sharif', paid[1])],
      loadingLabour: 0, rent: 1000, rentBy: 'Me', otherCosts: [], slipPhotos: [], day, ...fromStock });
    // An older truck that nobody paid for yet.
    const { truck: older } = await send([0, 0], undefined, 'LES-1');
    const { truck } = await send([5000, 2000]);
    expect([truck.number, lastEntry().title]).toEqual(['', 'Al-Madina #2 +1']);
    expect([who('madina').balance, who('madina').received, who('madina').sold]).toEqual([5000, 5000, 10_000]);
    expect([who('sharif').balance, who('sharif').received]).toEqual([8000, 2000]);
    expect(cash()).toBe(1000 - 1000 - 1000 + 7000);
    expect(readFake(pathsFake(`${B}/people/madina/lines/`).at(-1)!)).toMatchObject({ title: 'Sawdust · 10 munn', change: 0, paid: 5000 });
    // What was given for this truck does not go to the older one.
    const owed = () => { const paid = paidDrops(pathsFake(`${B}/trucks/`).map((path) => toTruck(raw(path))).reverse(), (id) => who(id).balance); return [paid.get(older.id), paid.get(truck.id)]; };
    expect(owed()).toEqual([[0, 0], [5000, 2000]]);
    // Changed: nothing is counted twice. More than the bill is not taken.
    await send([0, 9999], truck.id, 'les-7');
    expect([who('madina').balance, who('sharif').balance, who('sharif').received]).toEqual([10_000, 5000, 5000]);
    expect(cash()).toBe(1000 - 2000 + 5000);
    await repo().cancelEntry(lastEntry(), 'Wrong');
    expect([who('madina').balance, who('sharif').balance, who('sharif').received, cash()]).toEqual([5000, 5000, 0, 0]);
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
    const id = await repo().savePerson({ ...people()[0]!, id: '', names: { en: 'Noor Saw Mill', ur: '' }, phone: '' }, 0, 5000);
    const noor = toPerson(raw(`${B}/workshops/${id}`), true);
    expect(noor).toMatchObject({ balance: 5000, advanceGiven: 5000 });
    const lines = pathsFake(`${B}/workshops/${id}/lines/`).map(raw);
    expect(toLedger(noor, lines)).toMatchObject([{ title: 'Advance given · cash', balanceAfter: 5000, measure: 'AdvanceLeft' }]);
    await expect(repo().savePerson({ ...noor, id: '' })).rejects.toMatchObject({ field: 'name' });
  });

  const saved = () => cityList(pathsFake(`${B}/cities/`).map((p) => toCity(raw(p))), people(), warehouses(), false);

  it('new names of a city show on everyone in it, without touching them', async () => {
    const before = readFake(`${B}/workshops/ali`);
    await repo().renameCity('lhr', { en: ' Lahore Cantt ', ur: 'لاہور کینٹ' }, saved());
    expect(readFake(`${B}/cities/lhr`)).toMatchObject({ name: 'Lahore Cantt', urdu: 'لاہور کینٹ', nameLower: 'lahore cantt' });
    expect(people().filter((p) => p.city === 'Lahore Cantt')).toHaveLength(3);
    expect(warehouses()[0]!.city).toBe('Lahore Cantt');
    expect(readFake(`${B}/workshops/ali`)).toBe(before);
    // The entries of before say the new name too, in the language asked for.
    const names = { people: new Map(people().map((p) => [p.id, p])), warehouses: warehouses(), t: (text: string) => (text === 'Payment to {name}' ? '{name} کو ادائیگی' : text) };
    expect(entryIn(toEntry({ id: 'e', kind: 'StockIn', detail: 'Lahore · 1 workshop · Imran', warehouseId: 'w1' }), names).detail).toBe('Lahore Cantt · 1 workshop · Imran');
    expect(entryIn(toEntry({ id: 'e', kind: 'MoneyOut', title: 'Payment to Ali', personIds: ['ali'] }), names).title).toBe('\u2068Ali Workshop\u2069 کو ادائیگی');
  });

  it('a city can have either name or both, once', async () => {
    const id = await repo().addCity({ en: '', ur: ' ملتان ' }, saved());
    expect(readFake(`${B}/cities/${id}`)).toMatchObject({ name: '', urdu: 'ملتان', nameLower: 'ملتان', hidden: false });
    await expect(repo().addCity({ en: '', ur: 'لاهور' }, saved())).rejects.toThrow('You already have this city.');
    await expect(repo().addCity({ en: 'lahore ', ur: '' }, saved())).rejects.toThrow('You already have this city.');
    await expect(repo().addCity({ en: ' ', ur: 'م' }, saved())).rejects.toMatchObject({ field: 'name' });
    await expect(repo().renameCity(id, { en: 'Kasur', ur: '' }, saved())).rejects.toThrow('You already have this city.');
    // A hidden one comes back, with the name it did not have.
    await repo().setCityHidden('ksr', true);
    expect(await repo().addCity({ en: 'Kasur', ur: 'قصور' }, saved())).toBe('ksr');
    expect(readFake(`${B}/cities/ksr`)).toMatchObject({ name: 'Kasur', urdu: 'قصور', hidden: false });
  });

  it('a workshop is found twice under either of its names', async () => {
    const noor = { ...blankPerson, type: 'Workshop' as const, names: { en: '', ur: 'نور آرا' }, cityId: 'lhr' };
    const id = await repo().savePerson(noor);
    expect(readFake(`${B}/workshops/${id}`)).toMatchObject({ name: '', urdu: 'نور آرا', nameLower: 'نور آرا', cityId: 'lhr' });
    await expect(repo().savePerson({ ...noor, names: { en: 'Noor', ur: 'نور آرا' } })).rejects.toMatchObject({ field: 'name' });
    await repo().savePerson({ ...noor, cityId: 'ksr' });
  });
});

describe('a saved stock in is changed', () => {
  const cash = (count: number, rate: number, partnerId?: string): Pickup => ({ workshopId: '', kg: count * 40, rate, photos: [], seller: '', paidCash: true, ...(partnerId && { partnerId, partnerShare: 40 }) });
  const draft = (...pickups: Pickup[]): StockInDraft => ({ warehouseId: 'w2', day, labourerIds: [], pickups, costs: [], slipPhotos: [], note: '' });
  const save = (d: StockInDraft) => repo().saveStockIn(d);
  const yard = () => warehouses()[1]!;
  const lots = () => pathsFake(`${B}/lots/`).map((path) => toLot(raw(path)));
  const sell = (count: number) => repo().sendTruck({ warehouseId: 'w2', number: 'les-1', driver: '', ownerId: null, kg: count * 40, drops: [{ buyerId: 'madina', kg: count * 40, rate: 600, receivedKg: null, paid: 0, less: 0 }],
    loadingLabour: 0, rent: 0, rentBy: 'Me', otherCosts: [], slipPhotos: [], day, ...fromStock });
  const who = (id: string) => people().find((p) => p.id === id)!;
  beforeEach(() => seedFake(`${B}/people/usman`, { name: 'Usman', type: 'Partner', partnerRole: 'Collect', sharePercent: 40, cityId: 'lhr' }));

  it('more labour and costs are added, and count once', async () => {
    const d = draft({ workshopId: 'ali', kg: 2400, rate: 350, photos: [] }, cash(20, 300));
    const first = await save({ ...d, slipPhotos: ['a'] });
    const changed = { ...d, labourerIds: ['bilal'], costs: [{ label: 'Loader rickshaw rent', amount: 1200 }], slipPhotos: ['a', 'b'], changes: first };
    const second = await save(changed);
    expect(entry(first).status).toBe('Cancelled');
    const total = 21_000 + 6000 + 1200 + 1600;
    const right = () => {
      expect(yard()).toMatchObject({ stockKg: 3200, avgCostPerMunn: total / 80 });
      expect([who('ali').balance, who('bilal').balance, readFake(B)?.cash]).toEqual([50_000 - 21_000, 1600, 1000 - 7200]);
    };
    right();
    expect(entry(second).photos).toEqual(['a', 'b']);
    expect(readFake(B)?.photoCount).toBe(2);
    // Saved once more with nothing changed, nothing moves.
    const third = await save({ ...changed, changes: second });
    right();
    expect(readFake(`${B}/entries/${third}`)?.firstSaved).toBe(readFake(`${B}/entries/${second}`)?.firstSaved);
    await expect(save({ ...changed, changes: first })).rejects.toThrow('This entry was cancelled.');
  });

  it('what was sold stays sold from the same stock, and cannot be taken out of it', async () => {
    const own = draft(cash(40, 400));
    const first = await save(own);
    await save(draft(cash(20, 600, 'usman')));
    expect((await sell(10)).truck.parts.map((p) => p.partnerId)).toEqual([null]);
    const worth = Math.round((yard().stockKg / 40) * yard().avgCostPerMunn);
    const second = await save({ ...own, costs: [{ label: 'Food', amount: 1000 }], changes: first });
    expect(yard().stockKg).toBe(2000);
    // Still the 30 munn of your own first, and all 20 of the shared ones after them; and what each cost.
    const now = owners(lots(), [yard()]);
    expect(now).toEqual({ mine: { kg: 1200, cost: worth + 1000 - 12_000 }, shared: { kg: 800, cost: 12_000 } });
    await expect(save({ ...draft(cash(9, 400)), changes: second })).rejects.toThrow('10 munn of this stock already left Second.');
    await expect(save({ ...own, warehouseId: 'w1', changes: second })).rejects.toThrow('already left');
    await save({ ...draft(cash(30, 400)), changes: second });
    expect(yard().stockKg).toBe(1600);
    expect((await sell(20)).truck.parts.map((p) => p.partnerId)).toEqual([null]);
  });

  it('a cash purchase becomes shared, and is his when it is sold', async () => {
    const first = await save(draft(cash(40, 400)));
    await save({ ...draft(cash(40, 400, 'usman')), changes: first });
    await sell(40);
    // Rs 24,000 less 16,000: 40% of 8,000.
    expect(who('usman').balance).toBe(3200);
  });

  it('what was agreed stays: the partner, the labour rate and the usual rate', async () => {
    const id = await save({ ...draft({ workshopId: 'ali', kg: 4000, rate: 350, photos: [] }), labourerIds: ['bilal'] });
    const old = entry(id);
    seedFake(`${B}/people/bilal`, { ...readFake(`${B}/people/bilal`), rate: 'Rs 30 per munn' });
    seedFake(`${B}/workshops/ali`, { ...readFake(`${B}/workshops/ali`), rate: 'Rs 400 per munn', partnerId: 'usman' });
    expect([wageIn(old, 'bilal', who('bilal'), 4000, 40), wageIn(old, 'bilal', who('bilal'), 2000, 40), wageIn(undefined, 'bilal', who('bilal'), 2000, 40)]).toEqual([2000, 1000, 1500]);
    const known = new Map(people().map((p) => [p.id, p]));
    expect(newRates({ pickups: old.pickups }, known, old)).toEqual([]);
    expect(newRates({ pickups: [{ ...old.pickups[0]!, rate: 360 }] }, known, old)).toEqual([['ali', 360]]);
    // The same for a truck: a buyer's rate it already had is not brought back.
    const truck = { drops: [{ buyerId: 'madina', kg: 400, rate: 111, receivedKg: null, paid: 0, less: 0 }] };
    expect(newRates(truck, known, truck)).toEqual([]);
    expect(newRates(truck, known)).toEqual([['madina', 111]]);
    // Shared since, but not then; and what is chosen on the purchase comes before both.
    expect([sharedWith('ali', known), sharedWith('ali', known, old.pickups), sharedWith('ali', known, [], ONLY_MINE)]).toEqual([{ partnerId: 'usman', partnerShare: 40 }, {}, {}]);
    expect([sharedWith('', known), sharedWith('', known, [], 'usman')]).toEqual([{}, { partnerId: 'usman', partnerShare: 40 }]);
  });

  it('mine and partnership are all of it, to the rupee', async () => {
    const mixed = entry(await save({ ...draft(cash(10, 400), cash(20, 500, 'usman')), costs: [{ label: 'Food', amount: 1000 }] }));
    const own = entry(await save(draft(cash(5, 300))));
    expect([whoseIs(mixed), whoseIs(own)]).toEqual(['All', 'Mine']);
    expect([partOf(mixed, 'Mine'), partOf(mixed, 'Shared')]).toEqual([{ kg: 400, cost: 4333 }, { kg: 800, cost: 10_667 }]);
    expect(partOf(mixed, 'All').cost).toBe(stockCost(mixed).total);
    expect(mineAndShared([mixed, own])).toEqual({ mine: { kg: 600, cost: 5833 }, shared: { kg: 800, cost: 10_667 } });
    expect(pickupsOf(own, 'Shared')).toEqual([]);
  });

  it('is refused where another record depends on it', async () => {
    const e = entry(await save(draft(cash(5, 300, 'usman'))));
    expect([e, { ...e, refId: 't1' }, { ...e, insideRate: 500 }, { ...e, pickups: [{ ...e.pickups[0]!, workshopId: 'biz-b2' }] }].map(mayChange)).toEqual([true, false, false, false]);
  });
});

describe('old records with the name of a city', () => {
  it('show it to the staff before the owner has come by', () => {
    const ali = placePerson(toPerson({ id: 'ali', name: 'Ali', city: 'Lahore' }, true), new Map([['x1', { en: 'Lahore', ur: '' }]]), false);
    expect(ali.city).toBe('Lahore');
    expect(inCities([ali], ['Lahore'])).toEqual([ali]);
    expect(inCities([ali], ['Kasur'])).toEqual([]);
  });

  it('get its id, in every place, once', async () => {
    resetFake();
    const month = { bought: 1, 'byCity.lahore ': 100, 'byCity.Other': 5 };
    seedFake(B, { name: 'Yard', city: 'Lahore' });
    seedFake('users/u1', { businesses: { b1: { name: 'Yard' } } });
    seedFake(`${B}/cities/x1`, { name: 'Lahore', nameLower: 'lahore', hidden: false });
    seedFake(`${B}/workshops/ali`, { name: 'Ali', city: 'lahore ' });
    seedFake(`${B}/people/madina`, { name: 'Madina', city: 'Kot Radha Kishan' });
    // Saved by the staff a moment before: there was only a name to give.
    seedFake(`${B}/people/noor`, { name: 'Noor', cityId: 'Lahore' });
    seedFake(`${B}/warehouses/w1`, { name: 'Main', city: 'Lahore' });
    seedFake(`${B}/staff/s1`, { name: 'Imran', cities: ['Lahore'], warehouses: 'Lahore warehouse', warehouseIds: ['w1'] });
    seedFake(`${B}/months/2026-12`, { bought: 5, byCity: { Lahore: 60, 'lahore ': 40, Other: 5 } });
    seedFake(`${B}/entries/e1`, { kind: 'StockIn', effects: { cash: -5, month } });
    await convertCities('b1', 'u1');
    expect(readFake(B)).toEqual({ name: 'Yard', cityId: 'x1' });
    expect(readFake('users/u1')).toEqual({ businesses: { b1: { name: 'Yard', cityId: 'x1', detail: '' } } });
    expect(readFake(`${B}/people/noor`)).toEqual({ name: 'Noor', cityId: 'x1' });
    expect(readFake(`${B}/cities/x1`)).toMatchObject({ name: 'Lahore', urdu: 'لاہور' });
    expect(readFake(`${B}/workshops/ali`)).toEqual({ name: 'Ali', cityId: 'x1' });
    expect(readFake(`${B}/people/madina`)).toEqual({ name: 'Madina', cityId: 'c-kot-radha-kishan' });
    expect(readFake(`${B}/cities/c-kot-radha-kishan`)).toMatchObject({ name: 'Kot Radha Kishan', urdu: '', hidden: false });
    expect(readFake(`${B}/staff/s1`)).toEqual({ name: 'Imran', cities: ['x1'], warehouseIds: ['w1'] });
    expect(readFake(`${B}/months/2026-12`)).toEqual({ bought: 5, byCity: { x1: 100, Other: 5 } });
    expect(readFake(`${B}/entries/e1`)).toEqual({ kind: 'StockIn', effects: { cash: -5, month: { bought: 1, 'byCity.x1': 100, 'byCity.Other': 5 } } });
    // A second time changes nothing.
    const after = pathsFake(B).map((path) => readFake(path));
    await convertCities('b1', 'u1');
    expect(pathsFake(B).map((path) => readFake(path))).toEqual(after);
  });
});

describe('a truck filled at the workshops, shared with partners', () => {
  beforeEach(() => {
    seedFake(`${B}/people/usman`, { name: 'Usman', type: 'Partner', partnerRole: 'Collect', cityId: 'lhr' });
    seedFake(`${B}/people/kamran`, { name: 'Kamran', type: 'Partner', partnerRole: 'Supply', cityId: 'lhr' });
    seedFake(`${B}/workshops/ali`, { name: 'Ali Workshop', cityId: 'lhr', rate: 'Rs 400 per munn', balance: 50000, advanceGiven: 50000, partnerId: 'usman' });
    seedFake(`${B}/workshops/rana`, { name: 'Rana Furniture', cityId: 'ksr', rate: 'Rs 400 per munn', balance: 0 });
  });
  const draft = {
    warehouseId: '', number: 'LES-4521', driver: '', ownerId: null, kg: 4000, drops: [{ buyerId: 'madina', kg: 4000, rate: 750, receivedKg: null, paid: 0, less: 0 }], loadingLabour: 0, rent: 4000, rentBy: 'Me' as const, otherCosts: [],
    slipPhotos: [], day, pickups: [{ workshopId: 'ali', kg: 2400, rate: 400, photos: [], partnerId: 'usman' }, { workshopId: 'rana', kg: 1600, rate: 400, photos: [] }], collectCost: 3000, insideRate: 550, supplyPartnerId: 'kamran', supplyShare: 50,
  };
  const who = (id: string) => people().find((p) => p.id === id)!;
  const trucks = () => pathsFake(`${B}/trucks/`).map((path) => toTruck(raw(path))).reverse();
  const stockIns = () => pathsFake(`${B}/entries/`).map((path) => toEntry(raw(path))).reverse();
  /** Ready and waiting of a partner, as the pages show them. */
  const his = (id: string) => {
    const paid = paidOf(trucks(), (buyer) => who(buyer).balance);
    const waiting = waitingFor([who(id)], trucks(), paid).get(id)!;
    return { ready: who(id).balance - waiting, waiting, rows: partnerRows(who(id), trucks(), paid, stockIns()).map((row) => [row.share.amount, row.ready, row.due]) };
  };
  const pay = (personId: string, moneyIn: boolean, amount: number) => repo().savePayment({ personId, moneyIn, amount, method: 'Cash', isAdvance: false, photos: [], day });
  const month = () => readFake(`${B}/months/${day.slice(0, 7)}`);

  it('moves every balance once, and the inside price moves none', async () => {
    const before = warehouses().map((w) => w.stockKg);
    const { truck } = await repo().sendTruck(draft);
    expect(truckMoney(truck)).toMatchObject({ sale: 75000, whole: 28000, collectProfit: 12000, supply: 16000, shared: 11600, profit: 16400 });
    expect(who('ali')).toMatchObject({ balance: 26000, advanceUsed: 24000 });
    expect(who('rana')).toMatchObject({ balance: -16000 });
    expect(who('madina')).toMatchObject({ balance: 75000, sold: 75000 });
    expect(who('usman')).toMatchObject({ balance: 3600, wagesEarned: 3600 });
    expect(who('kamran')).toMatchObject({ balance: 8000, wagesEarned: 8000 });
    expect(warehouses().map((w) => w.stockKg)).toEqual(before);
    // Only the labour and the rent were paid.
    expect(readFake(B)).toMatchObject({ cash: 1000 - 7000, insideRate: 550 });
    expect(month()).toMatchObject({ bought: 40000, boughtKg: 4000, sales: 75000, soldKg: 4000, trucks: 1, costs: 7000, shares: 11600, profit: 16400, byCity: { lhr: 2400, ksr: 1600 } });
  });

  it('a share is ready as far as the buyer has paid, the oldest truck first', async () => {
    await repo().sendTruck(draft);
    expect(his('usman')).toEqual({ ready: 0, waiting: 3600, rows: [[3600, 0, 0]] });
    await pay('madina', true, 37500);
    expect(his('usman')).toEqual({ ready: 1800, waiting: 1800, rows: [[3600, 1800, 1800]] });
    expect(his('kamran')).toEqual({ ready: 4000, waiting: 4000, rows: [[8000, 4000, 4000]] });
    // A second truck does not take the money of the first.
    await repo().sendTruck({ ...draft, number: 'LES-2' });
    expect(his('usman')).toEqual({ ready: 1800, waiting: 5400, rows: [[3600, 0, 0], [3600, 1800, 1800]] });
    await pay('usman', false, 1800);
    expect(who('usman').wagesSettled).toBe(1800);
    expect(his('usman')).toMatchObject({ ready: 0, rows: [[3600, 0, 0], [3600, 1800, 0]] });
    await pay('madina', true, 112500);
    expect(his('usman')).toEqual({ ready: 5400, waiting: 0, rows: [[3600, 3600, 3600], [3600, 3600, 1800]] });
  });

  it('changing or cancelling the truck puts everything right, and what was paid too much is cut from the next share', async () => {
    const before = totals();
    const { truck } = await repo().sendTruck(draft);
    await repo().sendTruck({ ...draft, id: truck.id, drops: [{ ...draft.drops[0]!, less: 5000 }] });
    expect(who('madina').balance).toBe(70000);
    expect([who('usman').balance, who('kamran').balance]).toEqual([3600, 5500]);
    expect(month()).toMatchObject({ bought: 40000, sales: 70000, profit: 13900, trucks: 1 });
    await repo().cancelEntry(lastEntry(), 'Entered twice');
    expect(totals()).toEqual(before);
    expect(trucks()).toMatchObject([{ cancelled: true }]);
    expect(pathsFake(`${B}/entries/`).map((path) => readFake(path)?.status)).toEqual(['Cancelled', 'Cancelled', 'Cancelled', 'Cancelled']);

    await repo().sendTruck(draft);
    await pay('madina', true, 75000);
    await pay('usman', false, 3600);
    await repo().cancelEntry(entry(pathsFake(`${B}/entries/`).at(-3)!.split('/').at(-1)!), 'Wrong amount');
    expect(his('usman')).toMatchObject({ ready: -3600, waiting: 0 });
  });

  it('needs the price to your own business only when someone shares', async () => {
    await expect(repo().sendTruck({ ...draft, insideRate: 0 })).rejects.toMatchObject({ field: 'insideRate' });
    const mine = draft.pickups.map(({ partnerId: _none, ...p }) => p);
    const { truck } = await repo().sendTruck({ ...draft, pickups: mine, supplyPartnerId: null, insideRate: 0 });
    expect(truckMoney(truck)).toMatchObject({ shares: [], profit: 28000 });
    await repo().shareWorkshops('usman', ['rana']);
    expect([who('ali').partnerId, who('rana').partnerId]).toEqual([null, 'usman']);
  });

  it('each partner has his own percentage, and what was saved before keeps its own', async () => {
    expect([who('usman').sharePercent, blankPerson.sharePercent]).toEqual([50, 50]);
    await repo().savePerson({ ...who('usman'), sharePercent: 40 }, 0, 0);
    expect(sharedWith('ali', new Map(people().map((p) => [p.id, p])))).toEqual({ partnerId: 'usman', partnerShare: 40 });
    const { truck } = await repo().sendTruck(draft);
    // Saved with no percentage, as before there was one: half.
    expect(who('usman').balance).toBe(3600);
    expect(sharedWith('ali', new Map(people().map((p) => [p.id, p])), trucks()[0]!.pickups)).toEqual({ partnerId: 'usman', partnerShare: 50 });
    await repo().sendTruck({ ...draft, id: truck.id, pickups: [{ ...draft.pickups[0]!, partnerShare: 40 }, draft.pickups[1]!], supplyShare: 25 });
    expect([who('usman').balance, who('kamran').balance]).toEqual([2880, 4000]);
  });

  const bought = { warehouseId: 'w1', day, labourerIds: [], costs: [{ label: 'Loader rickshaw rent', amount: 4500 }], slipPhotos: [], note: '',
    pickups: [{ workshopId: 'ali', kg: 4000, rate: 400, photos: [], partnerId: 'usman', partnerShare: 40 }, { workshopId: 'rana', kg: 2000, rate: 345, photos: [] }] };

  it('his share comes when the sawdust is sold, to your other business or a buyer, and goes back when that is cancelled', async () => {
    seedFake('businesses/b2', { name: 'Trading', cash: 0, entryCount: 0, photoCount: 0 });
    seedFake('businesses/b2/staff/u1', { role: 'Owner' });
    seedFake('businesses/b2/warehouses/x1', { name: 'Shop', cityId: 'first', stockKg: 0, avgCostPerMunn: 0, fullCost: true });
    seedFake(`${B}/warehouses/w3`, { name: 'New yard', cityId: 'lhr', stockKg: 0, avgCostPerMunn: 0, fullCost: true });
    const buy = (kg: number, rate: number, partnerId?: string) => repo().saveStockIn({ ...bought, warehouseId: 'w3', costs: [{ label: 'Loader rickshaw rent', amount: kg / 2 }], pickups: [{ workshopId: 'ali', kg, rate, photos: [], ...(partnerId && { partnerId }) }] });
    const there = (path: string) => readFake(`businesses/b2${path}`);
    // 60 munn shared at 400 with 1,200 to bring it, then 60 of your own at 345: nobody gets anything yet.
    await buy(2400, 400, 'usman');
    await buy(2400, 345);
    expect(who('usman').balance).toBe(0);
    const cash = Number(readFake(B)!.cash);

    // 100 munn go: the 60 shared ones first, then 40 of the others.
    const sale = { warehouseId: 'w3', day, kg: 4000, rate: 550, paidNow: true, toBusinessId: 'b2', toBusinessName: 'Trading', toWarehouseId: 'x1' };
    const { truck, entryId } = await repo().sellStock(sale);
    expect(truck.parts).toEqual([{ partnerId: 'usman', percent: 50, kg: 2400, cost: 25200 }, { partnerId: null, percent: 50, kg: 1600, cost: 14600 }]);
    expect(truckMoney(truck)).toMatchObject({ shared: 3900, profit: 11300 });
    expect(his('usman')).toMatchObject({ ready: 3900, waiting: 0 });
    expect(entry(entryId)).toMatchObject({ title: 'Sold to Trading', status: 'Done' });
    expect(Number(readFake(B)!.cash) - cash).toBe(55000);
    // There it is a stock in at that price, paid from its cash.
    expect(there('/warehouses/x1')).toMatchObject({ stockKg: 4000, avgCostPerMunn: 550 });
    expect(there('')).toMatchObject({ cash: -55000, entryCount: 1 });
    expect(there('/people/biz-b1')).toMatchObject({ name: 'Collecting', type: 'Other', balance: 0 });

    // Cancelled here, it is gone there too, and whose sawdust it was is known again.
    await repo().cancelEntry(entry(entryId), 'Wrong');
    expect(who('usman').balance).toBe(0);
    expect(there('')).toMatchObject({ cash: 0 });
    expect(there('/warehouses/x1')).toMatchObject({ stockKg: 0 });

    // Not paid yet: a balance in both, and his share waits. One payment moves both.
    await repo().sellStock({ ...sale, kg: 2400, paidNow: false });
    expect([who('biz-b2').balance, there('/people/biz-b1')!.balance]).toEqual([33000, 33000]);
    expect(his('usman')).toMatchObject({ ready: 0, waiting: 3900 });
    await pay('biz-b2', true, 33000);
    expect([who('biz-b2').balance, there('/people/biz-b1')!.balance, there('')!.cash]).toEqual([0, 0, -33000]);
    expect(his('usman')).toMatchObject({ ready: 3900, waiting: 0 });

    // Someone who does not own the other one can do nothing there.
    seedFake('businesses/b2/staff/u1', { role: 'Manager' });
    await expect(repo().sellStock({ ...sale, kg: 40 })).rejects.toThrow('Only the owner of both businesses can do this.');
  });

  it('a stock in from a shared workshop needs its rate', async () => {
    await expect(repo().saveStockIn({ ...bought, pickups: [{ ...bought.pickups[0]!, rate: 0 }] })).rejects.toThrow('Type the rate');
  });
});
