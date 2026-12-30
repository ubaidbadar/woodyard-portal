/** The same records as the Android app (Models.kt). Money is whole rupees, weight is kg, days are "yyyy-MM-dd". */
import type { StockPart } from './lots';
import { noNames, type Names } from './names';

export type Role = 'Owner' | 'Manager' | 'Assistant';
export type PersonType = 'Workshop' | 'Buyer' | 'Labourer' | 'TruckOwner' | 'Driver' | 'Partner' | 'Staff' | 'Other';
export type EntryKind = 'StockIn' | 'Truck' | 'MoneyIn' | 'MoneyOut' | 'Advance' | 'Wages' | 'Expense' | 'Move' | 'Correction';
export type EntryStatus = 'Done' | 'Paid' | 'PartPaid' | 'Unpaid' | 'Cancelled' | 'OnRoad';
export type PayMethod = 'Cash' | 'Bank' | 'JazzCash' | 'Easypaisa' | 'Cheque';
export type RentBy = 'Me' | 'Buyer' | 'Shared';
export type SlipKind = 'StockIn' | 'Weighbridge' | 'Receipt' | 'Person' | 'Cnic';
export type ReminderKind = 'ToTake' | 'ToPay' | 'Wages';
export type Measure = 'Balance' | 'AdvanceLeft' | 'WagesDue';

export const typeLabel: Record<PersonType, string> = {
  Workshop: 'Workshop', Buyer: 'Buyer', Labourer: 'Labourer', TruckOwner: 'Truck owner', Driver: 'Driver', Partner: 'Partner', Staff: 'Staff', Other: 'Other',
};
export const typePlural: Record<PersonType, string> = {
  Workshop: 'Workshops', Buyer: 'Buyers', Labourer: 'Labour', TruckOwner: 'Truck owners', Driver: 'Drivers', Partner: 'Partners', Staff: 'Staff', Other: 'Others',
};
export const statusLabel: Record<EntryStatus, string> = {
  Done: 'Done', Paid: 'Paid', PartPaid: 'Part paid', Unpaid: 'Unpaid', Cancelled: 'Cancelled', OnRoad: 'On road',
};
export const slipLabel: Record<SlipKind, string> = {
  StockIn: 'Stock in slip', Weighbridge: 'Weighbridge slip', Receipt: 'Receipt', Person: 'Person', Cnic: 'CNIC',
};
export const reminderLabel: Record<ReminderKind, string> = { ToTake: 'To take', ToPay: 'To pay', Wages: 'Wages' };
export const payMethods: PayMethod[] = ['Cash', 'Bank', 'JazzCash', 'Easypaisa', 'Cheque'];
export const rentLabel: Record<RentBy, string> = { Me: 'I pay rent', Buyer: 'Buyer pays', Shared: 'Shared' };
export const measureLabel: Record<Measure, string> = { Balance: 'Bal', AdvanceLeft: 'Advance left', WagesDue: 'Wages due' };

/** `name` and `city` are in the chosen language (data/words.ts); what is saved is `names` and `cityId`. */
export interface Person {
  id: string; name: string; names: Names; type: PersonType; extraTypes: PersonType[]; city: string; cityId: string; cityNames: Names; area: string; phone: string; phone2: string;
  fatherName: string; rate: string | null; cnic: string; whatsapp: boolean; photo: string | null; cnicPhoto: string | null; note: string;
  balance: number; advanceGiven: number; advanceUsed: number; wagesEarned: number; wagesSettled: number; sold: number; received: number;
  /** Only on a partner: he collects from workshops, or he sells to buyers. What he earned is `wagesEarned`, what he was paid `wagesSettled`. */
  partnerRole: 'Collect' | 'Supply' | null;
  /** Only on a partner: how much of the profit on his side is his, in percent. What is saved keeps the percentage of its day. */
  sharePercent: number;
  /** Only on a workshop: the partner who shares its profit; null when it is all yours. */
  partnerId: string | null;
  /** Only on a buyer: how many trucks he was sent, ever. The next one gets the number after it. */
  trucks: number;
  /** Only on a partner, worked out when it is read: the part of his balance that waits for the buyers' money. */
  waiting: number;
}
export interface Warehouse {
  id: string; name: string; city: string; cityId: string; cityNames: Names; address: string; stockKg: number; inCharge: string | null; rent: number; capacityKg: number;
  /** With the labour and everything else paid to bring it in. */
  avgCostPerMunn: number; active: boolean; photo: string | null;
  /** False until the cost of an old warehouse is counted again (see convertCosts). */
  fullCost: boolean;
}
/** One change of a person's rate per munn, kept by itself. `entryId` is the stock in or truck it was changed on. */
export interface RateChange { id: string; from: number | null; to: number | null; day: string; by: string; entryId: string | null }
/** One purchase of sawdust in a stock in: from a workshop, or a cash purchase from anyone else. */
export interface Pickup {
  /** Blank for a cash purchase paid on the spot; the saved seller when something is still owed. */
  workshopId: string; kg: number; rate: number; photos: string[];
  /** Only on a cash purchase: the seller's name, '' when not given. */
  seller?: string; sellerPhone?: string;
  /** All of it paid in cash now. */
  paidCash?: boolean;
  /** Part payment: the cash given now, the rest goes on the account. */
  paidPart?: number;
  /** The partner who shares this workshop's profit, and his percentage on that day. */
  partnerId?: string; partnerShare?: number;
}
export interface Cost { label: string; amount: number }
export interface Entry {
  id: string; kind: EntryKind; title: string; detail: string; amount: number; weightKg: number; day: string; time: string; by: string;
  byUid: string | null; warehouseId: string | null; toWarehouseId: string | null; status: EntryStatus; photos: string[]; refId: string | null;
  personIds: string[]; pickups: Pickup[]; labourerIds: string[];
  /** Only on a stock in: what else was paid for it, what each labourer earned, and the note. */
  costs: Cost[]; wages: Record<string, number>; note: string;
  /** Only on a stock in with a shared workshop: the price per munn to your own business. */
  insideRate: number;
  method: PayMethod | null; typeId: string | null;
  /** What it did to the cash in hand. */
  cash: number;
  /** What of a truck's weight came out of the warehouse, when it carried other sawdust too. */
  stockKg: number | null;
  /** A truck that came back. */
  returned: boolean;
}
/** What an entry did to the stock of its warehouse. */
export const movedKg = (e: Pick<Entry, 'stockKg' | 'weightKg'>) => (e.stockKg !== null ? -e.stockKg : e.weightKg);
export interface TruckDrop { buyerId: string; kg: number; rate: number; receivedKg: number | null; /** What the buyer gave in cash when the truck was sent. */ paid: number; /** What was let go of the bill. */ less: number;
  /** The buyer pays for what the factory weighed (`receivedKg`) and not for what was sent. */ byFactory?: boolean; /** What of it came back. */ backKg?: number }
/** A finished order. Nothing of it can be changed until the owner opens it again. */
export interface Completed { day: string; /** The entries of the money that was taken when it was completed. */ payments: string[]; /** What was already let go of each drop before, to go back to. */ lessBefore: number[] }
/** The truck came back, with all of it or some (`backKg` of its drops), and that went into this warehouse as your own stock. `rent` is what bringing it back cost. */
export interface Returned { day: string; rent: number; warehouseId: string; /** The buyer cancelled the order. */ byBuyer: boolean }
export interface Truck {
  id: string; /** The number plate, when it was typed. The same truck goes many times: a trip is told by its `serial`. */ number: string; warehouseId: string; ownerId: string | null; driver: string; kg: number; drops: TruckDrop[]; loadingLabour: number;
  rent: number; rentBy: RentBy; otherCosts: Cost[]; avgCostPerMunn: number; step: 'Loaded' | 'OnRoad' | 'Delivered'; day: string; time: string; photos: string[];
  /** Bought at these workshops for this truck. The rest of its weight came out of the warehouse `warehouseId`, which is '' when nothing did. */
  pickups: Pickup[];
  /** Labour and rickshaw to collect it. */
  collectCost: number;
  /** The price per munn at which it goes to your own business; it divides the profit with the partners. */
  insideRate: number;
  supplyPartnerId: string | null;
  /** His percentage on that day. */
  supplyShare: number;
  cancelled: boolean;
  /** Whose sawdust it took out of the warehouse, when some of it there was shared. */
  parts: StockPart[];
  /** Not a truck but a sale to this other business of yours, whose name stands as the `number`. */
  soldTo: string | null;
  /** That business paid on the spot. */
  paidNow: boolean;
  /** Null while the order is open. */
  completed: Completed | null;
  returned: Returned | null;
  /** 4: the fourth truck to this buyer, ever. 0 on one that was saved before they were counted. */
  serial: number;
}
/** "Truck LES-4521", or only "Truck" when nobody typed its number. */
export const truckTitle = (t: Pick<Truck, 'soldTo' | 'number'>) => ((t.soldTo ? 'Sold to ' : 'Truck ') + t.number).trim();
export interface LedgerLine {
  id: string; title: string; detail: string; change: number; balanceAfter: number; day: string; hasSlip: boolean; cancelled: boolean; measure: Measure;
  /** The entry that made this line; '' for an opening balance. */
  entryId: string;
  /** Cash given for this line on the spot; it does not move the balance. */
  paid: number;
}
export interface Slip { id: string; kind: SlipKind; title: string; day: string | null }
export interface Reminder { id: string; title: string; detail: string; amount: number; kind: ReminderKind; day: string; personId: string | null; done: boolean; photos: string[] }
export interface ExpenseType { id: string; name: string; urdu: string; shown: boolean; order: number }
export interface MeasureUnit { id: string; name: string; kg: number; main: boolean }
export interface City { id: string; name: string; names: Names; hidden: boolean; workshops: number; people: number; warehouses: number }
export interface Business {
  id: string; name: string; phone: string; officeAddress: string; cityId: string; ownerUid: string; kgPerMunn: number; cash: number;
  entryCount: number; photoCount: number; logoPhotoId: string | null; setupDone: boolean;
  /** The usual price per munn to your own business; 0 until it is typed. */
  insideRate: number;
}
export interface StaffMember {
  id: string; name: string; login: string; role: Role; warehouseIds: string[]; permissions: Permission[];
  /** Ids of the cities whose people they see; none = all. */
  cities: string[];
}

export const permissionGroups = [
  { title: 'Money they can see', note: 'When off, the number is hidden and shows a lock.', items: [
    ['SeeProfit', 'Profit and margins', 'Home, reports, truck detail'],
    ['SeeBuyerBalances', 'What buyers owe you', 'To take, buyer ledgers'],
    ['SeeAdvance', 'Advance and what you owe', 'Workshop advance, wages, rent'],
    ['SeeMoneyTotals', 'Money on By city and reports', 'Totals in rupees, cash in hand, day book'],
    ['SeeRates', 'Prices and rates', 'Usual rates, rate and bill amount on stock in and sales'],
  ] },
  { title: 'Owner tools', note: '', items: [['ManageStaff', 'Manage staff and permissions', 'Settings, units, cities, backup']] },
  { title: 'What they can do', note: 'When off, the button is not shown.', items: [
    ['AddStockIn', 'Add stock in', 'Sawdust bought from workshops'],
    ['SendTrucks', 'Send trucks and sales', 'Trucks, buyers, deliveries'],
    ['AddMoney', 'Record payments and advance', 'Money in and out'],
    ['AddExpenses', 'Add expenses', 'Rent, diesel, bags, tea, repair'],
    ['EditPeople', 'Add and edit people and workshops', 'Names, phones, rates'],
    ['AddCities', 'Add cities', 'Off: pick from the list only'],
    ['EditOld', 'Edit or cancel old entries', 'Cancelled entries stay in the Day book'],
    ['MoveStock', 'Move and correct stock', 'Between warehouses, after weighing'],
    ['Export', 'Export and print', 'Excel, PDF and print buttons'],
  ] },
] as const;
export type Permission = (typeof permissionGroups)[number]['items'][number][0];
export const allPermissions: Permission[] = permissionGroups.flatMap((group) => group.items.map((item) => item[0]));

const assistant: Permission[] = ['AddStockIn', 'SendTrucks', 'AddMoney', 'AddExpenses'];
/** What a new staff member gets: an assistant sees no money, a manager sees everything but owner tools. */
export const defaultPermissions = (role: Role): Permission[] =>
  role === 'Owner' ? allPermissions : role === 'Manager' ? allPermissions.filter((item) => item !== 'ManageStaff') : assistant;
/** Which preset the switches match, or null (Custom) once changed. */
export const presetOf = (permissions: Permission[]): Role | null =>
  (['Assistant', 'Manager'] as const).find((role) => {
    const preset = defaultPermissions(role);
    return preset.length === permissions.length && preset.every((item) => permissions.includes(item));
  }) ?? null;

/** A mistake the person can fix; `field` names the box it belongs to. */
export class UserError extends Error {
  field?: string;
  constructor(message: string, field?: string) { super(message); this.field = field; }
}

export const advanceLeft = (p: Person) => p.advanceGiven - p.advanceUsed;
export const wagesDue = (p: Person) => p.wagesEarned - p.wagesSettled;
export const place = (p: Person) => (p.area ? `${p.area}, ${p.city}` : p.city);
const amountBefore = (rate: string | null, unit: string) => {
  const found = rate && new RegExp(`Rs ([\\d,]+) ${unit}`).exec(rate)?.[1];
  return found ? Number(found.replace(/,/g, '')) : null;
};
export const ratePerMunn = (p?: Person) => amountBefore(p?.rate ?? null, 'per munn');
export const dailyWage = (p?: Person) => amountBefore(p?.rate ?? null, 'per day');
export const rateLabel = (p: Person) => (dailyWage(p) !== null ? 'Daily wage' : p.rate ?? '');
/** What a labourer earns for carrying kg in one run. */
export function wageFor(p: Person | undefined, kg: number, kgPerMunn: number) {
  const rate = ratePerMunn(p);
  return rate !== null ? Math.round((kg / kgPerMunn) * rate) : dailyWage(p) ?? 0;
}
/** Workshops and buyers keep "they owe us" as plus; everyone else keeps "we owe them" as plus. */
const theyOweIsPlus = (type: PersonType) => type === 'Workshop' || type === 'Buyer';
export const weOweMore = (p: Person, rs: number) => (theyOweIsPlus(p.type) ? -rs : rs);
export const owedByMe = (p: Person) => Math.max(0, theyOweIsPlus(p.type) ? -p.balance : p.balance - p.waiting);

export const hasType = (p: Person, type: PersonType) => p.type === type || p.extraTypes.includes(type);

export const KG_PER_MUNN = 40;
export const pickupBill = (p: { kg: number; rate: number }) => Math.round((p.kg / KG_PER_MUNN) * p.rate);
/** Cash given on the spot, and the rest: cut from the advance, or owed. */
export const cashPaid = (p: Pickup) => (p.paidCash ? pickupBill(p) : Math.min(Math.max(p.paidPart ?? 0, 0), pickupBill(p)));
export const onAccount = (p: Pickup) => pickupBill(p) - cashPaid(p);
export const isDirect = (p: Pickup) => p.seller !== undefined;
/** Where a purchase came from; cash purchases under the same name count as one seller. */
export const sourceKey = (p: Pickup) => (isDirect(p) ? 'cash:' + p.seller!.trim().toLowerCase() : p.workshopId);
export const sourceName = (p: Pickup, people: Map<string, Person>) => (isDirect(p) ? p.seller!.trim() || 'Cash purchase' : people.get(p.workshopId)?.name ?? 'Workshop');
export const rentShare = (rent: number, by: RentBy) => (by === 'Me' ? rent : by === 'Buyer' ? 0 : Math.trunc(rent / 2));
/** What is left of a weight, without the dust of adding fractions. */
export const restOf = (kg: number, part: number) => (part === 0 ? kg : Math.max(0, Math.round((kg - part) * 1000) / 1000));
export const sum = <T>(list: T[], of: (item: T) => number) => list.reduce((total, item) => total + of(item), 0);

/** Until something else is typed, a partner gets half. */
export const HALF = 50;
/** Someone shares in this truck. */
export const hasPartner = (t: Pick<Truck, 'pickups' | 'supplyPartnerId'>) => t.supplyPartnerId !== null || t.pickups.some((p) => p.partnerId);

/**
 * Average cost per munn after stock arrived, or (both below zero) after an arrival was taken back, mixed by weight. Unknown costs never pull
 * the average to zero. It keeps parts of a rupee, so many small arrivals do not drift; pages and trucks use the whole rupee.
 */
export function blendAverage(stockKg: number, average: number, addKg: number, addCost: number) {
  const left = stockKg + addKg;
  if (!addKg || !addCost || left < 0.01) return average;
  const known = stockKg > 0 && average > 0;
  if (!known && addKg < 0) return average;
  const [kg, cost] = known ? [left, (stockKg / KG_PER_MUNN) * average + addCost] : [addKg, addCost];
  return cost > 0 ? Math.round((cost / (kg / KG_PER_MUNN)) * 10_000) / 10_000 : average;
}

/**
 * A workshop's or labourer's figures always add up to the balance, which every entry moves. Money given back, a bill or a balance from
 * before the app is in the balance only; here it finds its place, so "given, used, left" and "earned, paid, to pay" are never apart from it.
 */
export function settled(p: Person): Person {
  if (p.type === 'Workshop') {
    const advanceGiven = Math.max(0, p.balance + p.advanceUsed);
    return { ...p, advanceGiven, advanceUsed: advanceGiven - p.balance };
  }
  if (p.type !== 'Labourer') return p;
  let [due, left] = [wagesDue(p), advanceLeft(p)];
  const other = p.balance - (due - left);
  // He gave money back: first his advance goes down, then he is owed it. Below nothing, he has it as an advance.
  const back = other > 0 ? Math.min(other, Math.max(0, left)) : other;
  left -= back;
  due += other - back;
  [due, left] = [Math.max(0, due) + Math.max(0, -left), Math.max(0, left) + Math.max(0, -due)];
  const [wagesEarned, advanceGiven] = [Math.max(p.wagesEarned, due), Math.max(p.advanceGiven, left)];
  return { ...p, wagesEarned, wagesSettled: wagesEarned - due, advanceGiven, advanceUsed: advanceGiven - left };
}

/** New records before anything is typed. */
export const blankPerson: Person = {
  id: '', name: '', names: noNames, type: 'Buyer', extraTypes: [], city: '', cityId: '', cityNames: noNames, area: '', phone: '', phone2: '', fatherName: '', rate: null, cnic: '', whatsapp: true, photo: null,
  cnicPhoto: null, note: '', balance: 0, advanceGiven: 0, advanceUsed: 0, wagesEarned: 0, wagesSettled: 0, sold: 0, received: 0,
  partnerRole: null, sharePercent: HALF, partnerId: null, trucks: 0, waiting: 0,
};
export const blankWarehouse: Warehouse = { id: '', name: '', city: '', cityId: '', cityNames: noNames, address: '', stockKg: 0, inCharge: null, rent: 0, capacityKg: 0, avgCostPerMunn: 0, active: true, photo: null, fullCost: true };
