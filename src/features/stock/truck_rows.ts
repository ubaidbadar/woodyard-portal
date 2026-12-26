// The buyers of a truck as they are typed on Send truck, and what they become. The same rules as the phone app's Drops.kt.
import { boxText, rupees } from '../../data/format';
import { isDirect, KG_PER_MUNN, ratePerMunn, sum, type Cost, type Person, type RentBy, type Truck, type TruckDrop } from '../../data/model';
import { newRow, type Purchase } from './stock_rows';
import { weightKg, type WeightUnit } from '../shared/fields';
import type { WeightCells } from './weights';

/** `id` is the buyer's; the second drop for one buyer on an older truck gets "id#2". A blank rate is the usual one. */
export interface DropRow extends WeightCells { rate: string }
export const newDrop = (id: string): DropRow => ({ id, munn: '', kg: '', rate: '' });
export const buyerOf = (row: { id: string }) => row.id.split('#')[0]!;

export interface TruckBox { warehouseId: string; day: string; number: string; driver: string; ownerId: string; munn: string; loading: string; rent: string; rentBy: RentBy; costs: Cost[]; photos: string[];
  /** Only on a truck filled at the workshops: labour and rickshaw, the price to your own business, and what the buyer pays less. */
  collect: string; inside: string; less: string }
const money = (amount: number) => (amount > 0 ? String(amount) : '');

/** Empty for a new truck; everything as it was saved when one is being changed. */
export function truckBox(warehouseId: string, day: string, old?: Truck): TruckBox {
  if (!old) return { warehouseId, day, number: '', driver: '', ownerId: '', munn: '', loading: '', rent: '', rentBy: 'Me', costs: [], photos: [], collect: '', inside: '', less: '' };
  const spare = old.kg - sum(old.drops, (d) => d.kg);
  return { warehouseId: old.warehouseId, day: old.day, number: old.number, driver: old.driver, ownerId: old.ownerId ?? '', munn: spare > 0.01 ? boxText(old.kg / KG_PER_MUNN) : '',
    loading: money(old.loadingLabour), rent: money(old.rent), rentBy: old.rentBy, costs: old.otherCosts, photos: [],
    collect: money(old.collectCost), inside: money(old.insideRate), less: money(old.drops[0]?.less ?? 0) };
}
export const oldRows = (old: Truck): DropRow[] => old.drops.map((d, i) => {
  const before = old.drops.slice(0, i).filter((other) => other.buyerId === d.buyerId).length;
  return { id: before ? `${d.buyerId}#${before + 1}` : d.buyerId, munn: '', kg: boxText(d.kg), rate: money(d.rate) };
});

/** The purchases of a truck filled at the workshops, to be changed. */
export const oldPurchases = (old: Truck): Purchase[] => old.pickups.map((p) => ({
  ...newRow(isDirect(p) ? undefined : p.workshopId), kg: boxText(p.kg), rate: money(p.rate), seller: p.seller ?? '', pay: p.paidCash ? 'Cash' : p.paidPart !== undefined ? 'Part' : 'Account', part: money(p.paidPart ?? 0),
}));

/** The buyer's own rate, or what they paid on the last truck; 0 when neither is known. `trucks` come newest first. */
export const usualRate = (buyer: Person | undefined, trucks: Truck[]) =>
  ratePerMunn(buyer) ?? trucks.flatMap((truck) => truck.drops).find((d) => d.buyerId === buyer?.id && d.rate > 0)?.rate ?? 0;

export function toDrop(row: DropRow, unit: WeightUnit, usual: number, old?: Truck): TruckDrop {
  const kg = weightKg({ ...row, unit });
  const before = old && old.drops[oldRows(old).findIndex((other) => other.id === row.id)];
  // What the buyer weighed belongs to the weight it was sent with.
  return { buyerId: buyerOf(row), kg, rate: rupees(row.rate) || usual, receivedKg: before?.kg === kg ? before.receivedKg : null, paid: before?.paid ?? 0, less: before?.less ?? 0 };
}

/** What was weighed on the bridge, or else what the buyers get. */
export const truckKg = (box: TruckBox, drops: TruckDrop[]) => weightKg({ unit: 'Munn', munn: box.munn, kg: '' }) || sum(drops, (d) => d.kg);
