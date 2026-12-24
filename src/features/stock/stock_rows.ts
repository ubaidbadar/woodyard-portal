// A purchase as it is typed on Stock in, and what it becomes.
import { num, rupees } from '../../data/format';
import { KG_PER_MUNN, pickupBill, ratePerMunn, type Person, type Pickup } from '../../data/model';
import type { Problems } from '../../hooks/useSave';
import { weightKg, type WeightUnit } from '../shared/fields';

/** All on the account (cut from the advance, or owed), some cash now, or all cash now. */
export type Pay = 'Account' | 'Part' | 'Cash';
/** One row. `id` is the workshop's, or a "cash-…" id for a purchase from anyone else. A blank rate is the usual one. */
export interface Purchase { id: string; cash: boolean; seller: string; phone: string; munn: string; kg: string; rate: string; pay: Pay; part: string }

let cashRows = 0;
/** A cash purchase is paid on the spot unless they choose otherwise; a workshop's bill goes on its account. */
export const newRow = (workshopId?: string): Purchase => ({
  id: workshopId ?? `cash-${++cashRows}`, cash: !workshopId, seller: '', phone: '', munn: '', kg: '', rate: '', pay: workshopId ? 'Account' : 'Cash', part: '',
});

export const toPickup = (r: Purchase, unit: WeightUnit, workshop?: Person): Pickup => ({
  workshopId: r.cash ? '' : r.id, kg: weightKg({ ...r, unit }), rate: rupees(r.rate) || (ratePerMunn(workshop) ?? 0), photos: [],
  ...(r.cash && { seller: r.seller.trim(), ...(r.pay !== 'Cash' && { sellerPhone: r.phone.trim() }) }),
  ...(r.pay === 'Cash' && { paidCash: true }), ...(r.pay === 'Part' && { paidPart: rupees(r.part) }),
});

/** What the rate and payment sheet of a row still needs. */
export function rowProblems(r: Purchase, p: Pickup, rates: boolean): Problems {
  const bill = pickupBill(p);
  return {
    rate: rates && p.rate <= 0 && 'Type the rate',
    seller: r.cash && r.pay !== 'Cash' && !r.seller.trim() && "Type the seller's name",
    part: p.paidPart !== undefined && p.kg > 0 && (p.paidPart <= 0 ? 'Type how much you paid now' : bill > 0 && p.paidPart >= bill && 'It must be less than the bill'),
  };
}

/** The same weights in another unit: 2 munn becomes 80 kg and back. Both boxes keep what each of them had. */
export function inUnit(r: Purchase, from: WeightUnit, to: WeightUnit): Purchase {
  const kg = weightKg({ ...r, unit: from });
  if (to === 'Kg') return { ...r, munn: '', kg: kg ? num(kg) : '' };
  if (to === 'Munn') return { ...r, munn: kg ? num(kg / KG_PER_MUNN) : '', kg: '' };
  const whole = Math.floor(kg / KG_PER_MUNN + 1e-9);
  const rest = kg - whole * KG_PER_MUNN;
  return { ...r, munn: whole ? String(whole) : '', kg: rest > 0.005 ? num(rest) : '' };
}
