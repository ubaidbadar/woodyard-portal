// The buyers of a truck as they are typed on Send truck, and what they become. The same rules as the phone app's Drops.kt.
import { boxText, rupees } from '../../data/format';
import { ratePerMunn, sum, type Cost, type Person, type RentBy, type Truck, type TruckDrop } from '../../data/model';
import { dropBill } from '../../data/truck_money';
import { weightKg, type WeightUnit } from '../shared/fields';
import { personOf, rowId, type WeightCells } from './weights';

/** What a buyer gives when the truck is sent: nothing, a part of the bill (an advance), or all of it. */
export type BuyerPays = 'None' | 'Part' | 'Full';
export interface Paying { pay: BuyerPays; part: string }
export const notPaid: Paying = { pay: 'None', part: '' };
export const paidOn = ({ pay, part }: Paying, bill: number) => (pay === 'Full' ? bill : pay === 'Part' ? rupees(part) : 0);
/** What is wrong with it, or false. Without a rate there is no bill yet to compare with. */
export const payProblem = (p: Paying, bill: number) => p.pay === 'Part' && bill > 0 && (rupees(p.part) <= 0 ? 'Type how much the buyer gave' : rupees(p.part) >= bill && 'It must be less than the bill');
/** As it was saved. */
export const payingOf = (d?: TruckDrop): Paying => (!d || d.paid <= 0 ? notPaid : d.paid >= dropBill(d) ? { pay: 'Full', part: '' } : { pay: 'Part', part: String(d.paid) });
/** The drop with what is given for it. All of it is the whole bill of the day it was sent, also when the factory weighed less since. */
export const withPaid = (drop: TruckDrop, p: Paying): TruckDrop => ({ ...drop, paid: paidOn(p, p.pay === 'Full' ? Math.max(dropBill(drop), dropBill({ ...drop, byFactory: false })) : dropBill(drop)) });

/** `id` is the buyer's; the second drop for one buyer on an older truck gets "id#2". A blank rate is the usual one. */
export interface DropRow extends WeightCells, Paying { rate: string }
export const newDrop = (id: string): DropRow => ({ id, munn: '', kg: '', rate: '', ...notPaid });

export interface TruckBox { warehouseId: string; day: string; number: string; driver: string; ownerId: string; /** Labour and rickshaw: to collect it, or to load your own stock. */ labour: string; rent: string; rentBy: RentBy; costs: Cost[]; photos: string[];
  /** The price to your own business. */
  inside: string }
const money = (amount: number) => (amount > 0 ? String(amount) : '');

/** Empty for a new truck; everything as it was saved when one is being changed. */
export function truckBox(warehouseId: string, day: string, old?: Truck): TruckBox {
  if (!old) return { warehouseId, day, number: '', driver: '', ownerId: '', labour: '', rent: '', rentBy: 'Me', costs: [], photos: [], inside: '' };
  return { warehouseId: old.warehouseId, day: old.day, number: old.number, driver: old.driver, ownerId: old.ownerId ?? '',
    labour: money(old.collectCost + old.loadingLabour), rent: money(old.rent), rentBy: old.rentBy, costs: old.otherCosts, photos: [], inside: money(old.insideRate) };
}
export const oldRows = (old: Truck): DropRow[] => old.drops.map((d, i) => ({ id: rowId(d.buyerId, old.drops.slice(0, i).map((other) => other.buyerId)), munn: '', kg: boxText(d.kg), rate: money(d.rate), ...payingOf(d) }));

/** The buyer's own rate, or what they paid on the last truck; 0 when neither is known. `trucks` come newest first. */
export const usualRate = (buyer: Person | undefined, trucks: Truck[]) =>
  ratePerMunn(buyer) ?? trucks.flatMap((truck) => truck.drops).find((d) => d.buyerId === buyer?.id && d.rate > 0)?.rate ?? 0;

/** What one buyer of an older truck with several of them gets: the weight of his own row. */
export const toDrop = (row: DropRow, unit: WeightUnit, usual: number, old?: Truck) => soldDrop(row, weightKg({ ...row, unit }), usual, old);
/** The drop of a buyer who gets `kg`. What he weighed and what he was let off stay, whatever is corrected here. */
export function soldDrop(row: DropRow, kg: number, usual: number, old?: Truck): TruckDrop {
  const before = old && old.drops[oldRows(old).findIndex((other) => other.id === row.id)];
  return withPaid({ buyerId: personOf(row), kg, rate: rupees(row.rate) || usual, receivedKg: before?.receivedKg ?? null, byFactory: before?.byFactory, paid: 0, less: before?.less ?? 0 }, row);
}

/** A truck saved with more buyers than one: each keeps his own weight. Any other truck goes to one buyer, who gets all of it. */
export const isMany = (old?: Truck) => (old?.drops.length ?? 0) > 1;
/** What was on an older truck and not sold. */
export const spareKg = (old?: Truck) => { const spare = old && !isMany(old) ? old.kg - sum(old.drops, (d) => d.kg) : 0; return spare > 0.01 ? spare : 0; };
