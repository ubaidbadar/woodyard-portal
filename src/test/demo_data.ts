import { shiftDay, today } from '../data/format';
import { allPermissions } from '../data/model';
import { toCity, toPerson, toWarehouse } from '../data/read';
import { cityNames, placePerson, placeWarehouse } from '../data/words';
import { createRepo } from '../data/repo';
import { pathsFake, readFake, seedFake } from './fake_firestore';

/** Sample records for demo mode, made by the same saves the pages use, so every total adds up. */
const B = 'businesses/demo';
const raw = (path: string) => ({ ...readFake(path), id: path.split('/').at(-1)! });
const list = (name: string) => pathsFake(`${B}/${name}/`).filter((p) => p.split('/').length === 4);
const person = (kind: 'people' | 'workshops', id: string, name: string, cityId: string, more: Record<string, unknown> = {}) =>
  seedFake(`${B}/${kind}/${id}`, { name, urdu: '', nameLower: name.toLowerCase(), cityId, phone: '', whatsapp: true, type: 'Workshop', balance: 0, ...more });

export async function seedDemo() {
  // `?gone`: the login is still there, but the database was emptied.
  if (location.search.includes('gone')) return;
  // `?new` starts like a new owner: no business yet.
  if (location.search.includes('new')) return seedFake('users/owner', { name: 'Rehan', login: '0300 1234567', businesses: {} });
  seedFake('users/owner', { name: 'Rehan', login: '0300 1234567', businesses: { demo: { name: 'WoodYard Traders', role: 'Owner', detail: '' } } });
  seedFake('users/imran', { name: 'Imran', login: '0301 5550142', businesses: { demo: { name: 'WoodYard Traders', role: 'Assistant', detail: 'Staff · Assistant' } } });
  seedFake(B, { name: 'WoodYard Traders', phone: '0300 1234567', cityId: 'lahore', officeAddress: '12 Ravi Road, Lahore', ownerUid: 'owner', onboardingSkipped: true, kgPerMunn: 40, cash: 250000, entryCount: 0, photoCount: 0 });
  seedFake(`${B}/staff/owner`, { name: 'Rehan', login: '0300 1234567', role: 'Owner', permissions: [] });
  seedFake(`${B}/staff/imran`, { name: 'Imran', login: '0301 5550142', role: 'Assistant', warehouseIds: ['lhr'], permissions: allPermissions.slice(6, 10) });
  [['Lahore', 'لاہور'], ['Faisalabad', 'فیصل آباد'], ['Gujranwala', 'گوجرانوالہ'], ['Kasur', 'قصور'], ['Sheikhupura', '']].forEach(([name, urdu]) =>
    seedFake(`${B}/cities/${name!.toLowerCase()}`, { name, urdu, nameLower: name!.toLowerCase(), hidden: false }));
  [['lhr', 'Lahore', 'Imran', 32000, 365, 25000], ['fsd', 'Faisalabad', 'Tariq', 34000, 350, 22800], ['guj', 'Gujranwala', 'Rehan', 16000, 340, 0]].forEach(([id, city, inCharge, stockKg, avgCostPerMunn, rent]) =>
    seedFake(`${B}/warehouses/${id}`, { name: String(city), cityId: String(city).toLowerCase(), inCharge, stockKg, avgCostPerMunn, rent, fullCost: true }));
  [['truck', 'Truck rent', 'ٹرک کرایہ'], ['cash', 'Diesel', 'ڈیزل'], ['tea', 'Tea and food', 'چائے پانی'], ['edit', 'Repair', 'مرمت']].forEach(([id, name, urdu], order) => seedFake(`${B}/expenseTypes/${id}`, { name, urdu, shown: true, order }));
  [['munn', 'Munn', 40], ['kg', 'Kg', 1], ['sack', 'Sack', 20]].forEach(([id, name, kg]) => seedFake(`${B}/units/${id}`, { name, kg, main: id === 'munn' }));
  const workshop = (id: string, name: string, urdu: string, city: string, rate: number, advance: number) => person('workshops', id, name, city, { urdu, phone: '0300 1234567', rate: `Rs ${rate} per munn`, balance: advance, advanceGiven: advance });
  workshop('ali', 'Ali Workshop', 'علی ورکشاپ', 'lahore', 350, 0);
  workshop('hamid', 'Hamid Furniture', 'حامد فرنیچر', 'faisalabad', 345, 40000);
  workshop('rana', 'Rana Furniture', 'رانا فرنیچر', 'faisalabad', 340, 12000);
  workshop('noor', 'Noor Saw Mill', 'نور آرا مشین', 'faisalabad', 340, 13000);
  workshop('sheikh', 'Sheikh Wood Works', '', 'gujranwala', 330, 120000);
  const madeBy = { type: 'Labourer', rate: 'Rs 20 per munn' };
  ['Bashir', 'Bilal', 'Sajid'].forEach((name) => person('people', name.toLowerCase(), name, 'lahore', madeBy));
  person('people', 'madina', 'Al-Madina Bricks', 'kasur', { type: 'Buyer', phone: '0321 5550199', fatherName: 'Haji Rafiq', rate: 'Rs 520 per munn', balance: 250000 });
  person('people', 'ghazi', 'Ghazi Bricks', 'sheikhupura', { type: 'Buyer', rate: 'Rs 510 per munn', balance: 150000 });
  person('people', 'karim', 'Karim Goods', 'lahore', { type: 'TruckOwner', balance: 18000 });

  const cities = () => cityNames(list('cities').map((p) => toCity(raw(p))));
  const repo = () => createRepo({ bid: 'demo', businessName: 'WoodYard Traders', me: { uid: 'owner', name: 'Rehan' }, kgPerMunn: 40, insideRate: 0,
    people: [...list('people').map((p) => toPerson(raw(p))), ...list('workshops').map((p) => toPerson(raw(p), true))].map((p) => placePerson(p, cities(), false)),
    warehouses: list('warehouses').map((p) => placeWarehouse(toWarehouse(raw(p)), cities(), false)) });
  const day = (back: number) => shiftDay(today(), -back);
  const pay = (personId: string, moneyIn: boolean, amount: number, isAdvance: boolean, back: number, method: 'Cash' | 'Bank' = 'Cash') => repo().savePayment({ personId, moneyIn, amount, method, isAdvance, photos: [], day: day(back) });
  const collect = (warehouseId: string, back: number, pickups: [string, number, number][]) => repo().saveStockIn({ warehouseId, day: day(back), labourerIds: ['bashir', 'bilal', 'sajid'],
    pickups: pickups.map(([workshopId, munn, rate]) => ({ workshopId, kg: munn * 40, rate, photos: [] })), costs: [{ label: 'Loader rickshaw', amount: 1500 }], slipPhotos: [], note: '' });
  const send = (number: string, back: number, drops: [string, number, number][]) => repo().sendTruck({ warehouseId: 'lhr', number, driver: 'Aslam', ownerId: 'karim', kg: drops.reduce((n, d) => n + d[1] * 40, 0),
    drops: drops.map(([buyerId, munn, rate]) => ({ buyerId, kg: munn * 40, rate, receivedKg: null, paid: 0, less: 0 })), loadingLabour: 4500, rent: 18000, rentBy: 'Me', otherCosts: [{ label: 'Toll tax', amount: 600 }], slipPhotos: [], day: day(back), pickups: [], collectCost: 0, insideRate: 0, supplyPartnerId: null, supplyShare: 50 });
  await pay('ali', false, 80000, true, 12);
  await collect('fsd', 9, [['hamid', 90, 345], ['rana', 40, 340]]);
  const first = await send('LEA-221', 6, [['madina', 200, 520]]);
  await repo().markDelivered(first.truck.id);
  await pay('madina', true, 140000, false, 5);
  await collect('lhr', 1, [['noor', 60, 340]]);
  await collect('lhr', 0, [['ali', 100, 350], ['noor', 50, 340]]);
  await send('LES-4521', 0, [['madina', 180, 520], ['ghazi', 120, 520]]);
  await pay('ghazi', true, 50000, false, 0);
  await repo().saveExpense({ typeId: 'tea', amount: 1200, warehouseId: 'lhr', truckId: null, paidNow: true, photos: [], day: day(0) }, 'Tea and food', '');
  await repo().payWages('bashir', 0, 1000);
  await repo().addReminder('ghazi', 100000, shiftDay(today(), 2), 'Promised on phone');
  if (!location.search.includes('partners')) return;
  // `?partners`: two partners and two trucks filled at the workshops.
  person('people', 'usman', 'Usman', 'lahore', { type: 'Partner', partnerRole: 'Collect', sharePercent: 40, phone: '0301 2345678' });
  person('people', 'kamran', 'Kamran', 'lahore', { type: 'Partner', partnerRole: 'Supply' });
  await repo().shareWorkshops('usman', ['ali', 'noor']);
  const straight = (number: string, back: number, pickups: [string, number, number, boolean][], rate: number) => repo().sendTruck({ warehouseId: '', number, driver: 'Aslam', ownerId: null, kg: pickups.reduce((n, p) => n + p[1] * 40, 0),
    pickups: pickups.map(([workshopId, munn, price, shared]) => ({ workshopId, kg: munn * 40, rate: price, photos: [], ...(shared && { partnerId: 'usman', partnerShare: 40 }) })), collectCost: 3000, insideRate: 550, supplyPartnerId: 'kamran', supplyShare: 50,
    drops: [{ buyerId: 'madina', kg: pickups.reduce((n, p) => n + p[1] * 40, 0), rate, receivedKg: null, paid: 0, less: 0 }], loadingLabour: 0, rent: 4000, rentBy: 'Me', otherCosts: [], slipPhotos: [], day: day(back) });
  await straight('LEB-880', 1, [['ali', 80, 400, true]], 750);
  await straight('LES-7000', 0, [['ali', 60, 400, true], ['rana', 40, 400, false]], 750);
  await pay('madina', true, 350000, false, 0, 'Bank');
  await repo().saveStockIn({ warehouseId: 'guj', day: day(0), labourerIds: [], pickups: [{ workshopId: 'ali', kg: 2400, rate: 400, photos: [], partnerId: 'usman', partnerShare: 40 }], costs: [{ label: 'Loader rickshaw', amount: 1200 }], slipPhotos: [], note: '' });
  // The owner's other business, which buys from this one.
  const T = 'businesses/trading';
  seedFake(T, { ...readFake(B), name: 'Trading', cash: 200000, entryCount: 0, photoCount: 0 });
  seedFake(`${T}/staff/owner`, readFake(`${B}/staff/owner`)!);
  for (const path of [...list('cities'), ...list('units'), ...list('expenseTypes')]) seedFake(path.replace(B, T), readFake(path)!);
  seedFake(`${T}/warehouses/shop`, { name: 'Shop', cityId: 'lahore', stockKg: 0, avgCostPerMunn: 0, active: true, fullCost: true });
  seedFake('users/owner', { ...readFake('users/owner'), businesses: { ...(readFake('users/owner')!.businesses as object), trading: { name: 'Trading', role: 'Owner' } } });
}
