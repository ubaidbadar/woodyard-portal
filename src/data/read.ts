import type { Lot } from './lots';
import type { DocumentData } from 'firebase/firestore';
import { today } from './format';
import { noNames, toNames as namesOf, type Names } from './names';
import { allPermissions, defaultPermissions, type Business, type City, type Cost, type Entry, type ExpenseType, type LedgerLine, type Measure,
  type MeasureUnit, type Permission, type Person, type Pickup, type RateChange, type Reminder, type Role, type Slip, type StaffMember, type Truck,
  type TruckDrop, type Warehouse, HALF, isDirect, movedKg, settled } from './model';

/** Document to record. A missing or odd field takes its default, so an old document never breaks a page. */
type Raw = DocumentData & { id: string };
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const text = (v: unknown) => (typeof v === 'string' && v ? v : null);
const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
/** A partner's percentage; what was saved before there was one is half. */
const percent = (v: unknown) => number(v) || HALF;
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((item): item is string => typeof item === 'string') : []);
const maps = (v: unknown) => (Array.isArray(v) ? v.filter((item): item is DocumentData => typeof item === 'object' && item !== null) : []);
const millis = (v: unknown) => (typeof v === 'object' && v !== null && 'toDate' in v ? (v as { toDate: () => Date }).toDate() : null);

/** Until the owner's visit has changed the old records (see convertCities), a city's name stands in for its id, also in a staff member's cities. */
const cityOf = (d: DocumentData) => ({ cityId: str(d.cityId) || str(d.city), cityNames: d.cityId ? noNames : namesOf(str(d.city)) });
const toNames = (d: DocumentData): Names => ({ en: str(d.name), ur: str(d.urdu) });
export const toPerson = (d: Raw, workshop = false): Person => settled({
  id: d.id, name: str(d.name) || str(d.urdu), names: toNames(d), type: workshop ? 'Workshop' : d.type ?? 'Other', extraTypes: workshop ? [] : strings(d.extraTypes) as Person['extraTypes'],
  city: '', ...cityOf(d), area: str(d.area), phone: str(d.phone), phone2: str(d.phone2), fatherName: str(d.fatherName), rate: text(d.rate),
  cnic: str(d.cnic), whatsapp: d.whatsapp !== false, photo: text(d.photo), cnicPhoto: text(d.cnicPhoto), note: str(d.note),
  balance: number(d.balance), advanceGiven: number(d.advanceGiven), advanceUsed: number(d.advanceUsed), wagesEarned: number(d.wagesEarned),
  wagesSettled: number(d.wagesSettled), sold: number(d.sold), received: number(d.received),
  partnerRole: d.type === 'Partner' ? (d.partnerRole === 'Supply' ? 'Supply' : 'Collect') : null, sharePercent: percent(d.sharePercent), partnerId: workshop ? text(d.partnerId) : null, trucks: number(d.trucks), waiting: 0,
});
export const toWarehouse = (d: Raw): Warehouse => ({
  id: d.id, name: str(d.name), city: '', ...cityOf(d), address: str(d.address), stockKg: number(d.stockKg), inCharge: text(d.inCharge),
  rent: number(d.rent), capacityKg: number(d.capacityKg), avgCostPerMunn: number(d.avgCostPerMunn), active: d.active !== false, photo: text(d.photo), fullCost: d.fullCost === true,
});
const toCosts = (v: unknown): Cost[] => maps(v).map((c) => ({ label: str(c.label), amount: number(c.amount) }));
const toPickup = (p: DocumentData): Pickup => ({
  workshopId: str(p.workshopId), kg: number(p.kg), rate: number(p.rate), photos: strings(p.photos), ...(typeof p.seller === 'string' && { seller: p.seller }), ...(typeof p.sellerPhone === 'string' && { sellerPhone: p.sellerPhone }),
  ...(p.paidCash === true && { paidCash: true }), ...(typeof p.paidPart === 'number' && { paidPart: p.paidPart }), ...(typeof p.partnerId === 'string' && { partnerId: p.partnerId, partnerShare: percent(p.partnerShare) }),
});
/** What an entry gave each labourer, as it was worked out when it was saved. */
const earned = (effects: unknown, labourerIds: string[]): Record<string, number> => {
  const people = ((effects as { people?: Record<string, { wagesEarned?: number }> } | undefined)?.people) ?? {};
  // A partner's share of a stock in is saved the same way, and is no wage.
  return Object.fromEntries(Object.entries(people).filter(([id, d]) => d.wagesEarned && labourerIds.includes(id)).map(([id, d]) => [id, d.wagesEarned!]));
};
export const toEntry = (d: Raw): Entry => ({
  id: d.id, kind: d.kind ?? 'Expense', title: str(d.title), detail: str(d.detail), amount: number(d.amount), weightKg: number(d.weightKg),
  day: str(d.day) || today(), time: str(d.time), by: str(d.by), byUid: text(d.byUid), warehouseId: text(d.warehouseId), toWarehouseId: text(d.toWarehouseId),
  status: d.status ?? 'Done', photos: strings(d.photos), refId: text(d.refId), personIds: strings(d.personIds), labourerIds: strings(d.labourerIds),
  pickups: maps(d.pickups).map(toPickup).filter((p) => p.workshopId || isDirect(p)),
  costs: toCosts(d.costs), wages: earned(d.effects, strings(d.labourerIds)), note: str(d.note), insideRate: number(d.insideRate),
  method: d.method ?? null, typeId: text(d.typeId), cash: number(d.effects?.cash),
  stockKg: typeof d.stockKg === 'number' ? d.stockKg : null, returned: d.returned === true,
});
/** When an entry was saved, in ms; for one that took the place of others, the first of them. */
export const firstSaved = (d: DocumentData) => number(d.firstSaved) || Number(millis(d.createdAt) ?? Date.now());
export const toRateChange = (d: Raw): RateChange => ({
  id: d.id, from: typeof d.from === 'number' ? d.from : null, to: typeof d.to === 'number' ? d.to : null, day: str(d.day) || today(), by: str(d.by), entryId: text(d.entryId),
});
export const toTruck = (d: Raw): Truck => ({
  id: d.id, number: str(d.number), warehouseId: str(d.warehouseId), ownerId: text(d.ownerId), driver: str(d.driver), kg: number(d.kg),
  drops: maps(d.drops).map((p): TruckDrop => ({ buyerId: str(p.buyerId), kg: number(p.kg), rate: number(p.rate), receivedKg: typeof p.receivedKg === 'number' ? p.receivedKg : null, paid: number(p.paid), less: number(p.less), byFactory: p.byFactory === true, backKg: number(p.backKg) })),
  loadingLabour: number(d.loadingLabour), rent: number(d.rent), rentBy: d.rentBy ?? 'Me', otherCosts: toCosts(d.otherCosts),
  avgCostPerMunn: number(d.avgCostPerMunn), step: d.step ?? 'OnRoad', day: str(d.day) || today(), time: str(d.time), photos: strings(d.photos),
  pickups: maps(d.pickups).map(toPickup), collectCost: number(d.collectCost), insideRate: number(d.insideRate), supplyPartnerId: text(d.supplyPartnerId), supplyShare: percent(d.supplyShare), cancelled: d.cancelled === true,
  parts: maps(d.parts).map((p) => ({ partnerId: text(p.partnerId), percent: percent(p.percent), kg: number(p.kg), cost: number(p.cost) })), soldTo: text(d.soldTo), paidNow: d.paidNow === true,
  completed: d.completed ? { day: str(d.completed.day), payments: strings(d.completed.payments), lessBefore: (d.completed.lessBefore ?? []).map(number) } : null,
  returned: d.returned ? { day: str(d.returned.day), rent: number(d.returned.rent), warehouseId: str(d.returned.warehouseId), byBuyer: d.returned.byBuyer === true } : null, serial: number(d.serial),
});
/** `lots/{entry}_{n}`: one owner's part of a stock in, with what is left of it. */
export const toLot = (d: Raw): Lot => ({ id: d.id, warehouseId: str(d.warehouseId), day: str(d.day) || today(), order: Number(millis(d.createdAt) ?? Date.now()), partnerId: text(d.partnerId), percent: percent(d.percent), kg: number(d.kg), cost: number(d.cost) });
export const toReminder = (d: Raw): Reminder => ({
  id: d.id, title: str(d.title), detail: str(d.detail), amount: number(d.amount), kind: d.kind ?? 'ToTake', day: str(d.day) || today(), personId: text(d.personId), done: d.done === true, photos: strings(d.photos),
});
export const toCity = (d: Raw): Pick<City, 'id' | 'names' | 'hidden'> => ({ id: d.id, names: toNames(d), hidden: d.hidden === true });
export const toExpenseType = (d: Raw): ExpenseType => ({ id: d.id, name: str(d.name), urdu: str(d.urdu), shown: d.shown !== false, order: number(d.order) });
export const toUnit = (d: Raw): MeasureUnit => ({ id: d.id, name: str(d.name), kg: number(d.kg), main: d.main === true });
export const toSlip = (d: Raw): Slip => ({ id: str(d.photo), kind: d.kind ?? 'Receipt', title: str(d.title), day: text(d.day) });
export const toStaff = (d: Raw): StaffMember => {
  const role: Role = d.role ?? 'Assistant';
  return {
    id: d.id, name: str(d.name), login: str(d.login), role, warehouseIds: strings(d.warehouseIds), cities: strings(d.cities),
    permissions: Array.isArray(d.permissions) ? strings(d.permissions).filter((p): p is Permission => allPermissions.includes(p as Permission)) : defaultPermissions(role),
  };
};
export const toBusiness = (d: Raw): Business => ({
  id: d.id, name: str(d.name), phone: str(d.phone), officeAddress: str(d.officeAddress), cityId: cityOf(d).cityId, ownerUid: str(d.ownerUid),
  kgPerMunn: number(d.kgPerMunn) > 0 ? number(d.kgPerMunn) : 40, cash: number(d.cash), entryCount: number(d.entryCount), photoCount: number(d.photoCount),
  logoPhotoId: text(d.logoPhotoId), insideRate: number(d.insideRate),
  // The owner is past the last setup step. Businesses made before this field was always written count once they have entries.
  setupDone: typeof d.onboardingSkipped === 'boolean' ? d.onboardingSkipped : number(d.entryCount) > 0,
});

/** What someone owed before the app comes before everything else, whatever day it was typed. */
const isOpening = (d: Raw) => d.title === 'Opening balance';
/**
 * A ledger by the date of each line, newest first, with the balance after each one. The lines come in the order they were
 * saved, but an entry can be saved today for a day last week; counted in that order the page and the PDF would not agree.
 * The balances are worked out backwards from the person's totals now, so the newest line always shows what is true today.
 */
export function toLedger(p: Person, docs: Raw[]): LedgerLine[] {
  let now = p.balance;
  const dayOf = (d: Raw) => str(d.day) || today();
  const sorted = docs.filter((d) => d.replaced !== true).sort((a, b) => Number(isOpening(a)) - Number(isOpening(b)) || dayOf(b).localeCompare(dayOf(a)));
  return sorted.map((d) => {
    const measure: Measure = d.measure ?? 'Balance';
    const change = number(d.change);
    const cancelled = d.cancelled === true;
    const balanceAfter = now;
    if (!cancelled) now -= change;
    return { id: d.id, title: str(d.title), detail: str(d.detail), change, balanceAfter, day: dayOf(d), hasSlip: d.hasSlip === true, cancelled, measure, entryId: str(d.entryId), paid: number(d.paid) };
  });
}

/** How an entry looks in one warehouse's list: a move arrives there as plus stock. */
export const seenFrom = (e: Entry, warehouseId: string): Entry =>
  e.kind === 'Move' && e.toWarehouseId === warehouseId && e.warehouseId !== warehouseId ? { ...e, title: 'Moved in', weightKg: Math.abs(e.weightKg), amount: 0 } : { ...e, weightKg: movedKg(e) };
