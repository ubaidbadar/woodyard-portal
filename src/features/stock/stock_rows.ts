// A purchase as it is typed on Stock in, and what it becomes.
import { boxText, rupees } from '../../data/format';
import { isDirect, onAccount, pickupBill, ratePerMunn, sum, type Cost, type Entry, type Person, type Pickup } from '../../data/model';
import { ONLY_MINE, sharedWith } from '../../data/truck_money';
import type { Problems } from '../../hooks/useSave';
import { weightKg, type WeightUnit } from '../shared/fields';
import { personOf, rowId, type WeightCells } from './weights';

/** All on the account (cut from the advance, or owed), some cash now, or all cash now. */
export type Pay = 'Account' | 'Part' | 'Cash';
/** One row. `id` is the workshop's, or a "cash-…" id for a purchase from anyone else. A blank rate is the usual one. `chosen` is the partner who shares it, or ONLY_MINE; blank follows the workshop. */
export interface Purchase extends WeightCells { cash: boolean; seller: string; phone: string; rate: string; pay: Pay; part: string; chosen: string }

let cashRows = 0;
/** A cash purchase is paid on the spot unless they choose otherwise; a workshop's bill goes on its account. */
export const newRow = (workshopId?: string): Purchase => ({
  id: workshopId ?? `cash-${++cashRows}`, cash: !workshopId, seller: '', phone: '', munn: '', kg: '', rate: '', pay: workshopId ? 'Account' : 'Cash', part: '', chosen: '',
});

/** The row of your own sawdust, among the workshops a truck was filled at. */
export const STOCK = 'stock';
/** What a truck was filled with, as it was saved: your own stock first. */
export const loadedRows = (stockKg: number, pickups: Pickup[]): Purchase[] => [...(stockKg > 0 ? [{ ...newRow(STOCK), kg: boxText(stockKg) }] : []), ...savedRows(pickups)];

const money = (amount: number) => (amount > 0 ? String(amount) : '');
/** Purchases as they were saved, to be changed. */
export const savedRows = (pickups: Pickup[]): Purchase[] => pickups.map((p, i) => ({
  ...newRow(isDirect(p) ? undefined : rowId(p.workshopId, pickups.slice(0, i).filter((other) => !isDirect(other)).map((other) => other.workshopId))), kg: boxText(p.kg), rate: money(p.rate), seller: p.seller ?? '', phone: p.sellerPhone ?? '',
  pay: p.paidCash ? 'Cash' : p.paidPart !== undefined ? 'Part' : 'Account', part: money(p.paidPart ?? 0), chosen: p.partnerId ?? ONLY_MINE,
}));

/** The rent has its own box, and is saved under this name with the other costs. */
export const RENT = 'Loader rickshaw rent';
/** The boxes of "More details": empty for a new stock in, everything as it was saved when one is being changed. */
export function detailBoxes(old?: Entry) {
  const rent = old?.costs.find((cost) => cost.label === RENT);
  return { rent: money(rent?.amount ?? 0), note: old?.note ?? '', costs: (old?.costs ?? []).filter((cost) => cost !== rent) as Cost[], photos: old?.photos ?? [] };
}
/** What this stock in, as it was saved, cut from the workshop's advance: changing it counts from before that. */
export const owedOn = (old: Entry | undefined, row: Purchase) => (row.cash ? 0 : sum(old?.pickups.filter((p) => p.workshopId === personOf(row)) ?? [], onAccount));

export const toPickup = (r: Purchase, unit: WeightUnit, workshop?: Person): Pickup => ({
  workshopId: r.cash ? '' : personOf(r), kg: weightKg({ ...r, unit }), rate: rupees(r.rate) || (ratePerMunn(workshop) ?? 0), photos: [],
  ...(r.cash && { seller: r.seller.trim(), ...(r.pay !== 'Cash' && { sellerPhone: r.phone.trim() }) }),
  ...(r.pay === 'Cash' && { paidCash: true }), ...(r.pay === 'Part' && { paidPart: rupees(r.part) }),
});

/** The purchase of a row, with who shares it; what was `agreed` on a saved one stays. */
export const toShared = (r: Purchase, unit: WeightUnit, people: Map<string, Person>, agreed?: Pickup[]): Pickup => {
  const id = r.cash ? '' : personOf(r);
  return { ...toPickup(r, unit, people.get(id)), ...sharedWith(id, people, agreed, r.chosen) };
};

/** What the rate and payment sheet of a row still needs. */
export function rowProblems(r: Purchase, p: Pickup, rates: boolean): Problems {
  const bill = pickupBill(p);
  return {
    rate: rates && p.rate <= 0 && 'Type the rate',
    seller: r.cash && r.pay !== 'Cash' && !r.seller.trim() && "Type the seller's name",
    part: p.paidPart !== undefined && p.kg > 0 && (p.paidPart <= 0 ? 'Type how much you paid now' : bill > 0 && p.paidPart >= bill && 'It must be less than the bill'),
  };
}
