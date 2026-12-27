import { boxText, munn, num } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import { weightKg, type WeightUnit } from '../shared/fields';

/** The weight boxes of one row. */
export interface WeightCells { id: string; munn: string; kg: string }

/** A row is the person's id; the second one for the same person on an older entry gets "id#2". */
export const personOf = (row: { id: string }) => row.id.split('#')[0]!;
/** The row for `id` when these came before it. */
export const rowId = (id: string, before: string[]) => { const same = before.filter((other) => other === id).length; return same ? `${id}#${same + 1}` : id; };

/** The same weights in another unit: 2 munn becomes 80 kg and back. */
export function inUnit<T extends WeightCells>(r: T, from: WeightUnit, to: WeightUnit): T {
  const kg = weightKg({ ...r, unit: from });
  if (to === 'Kg') return { ...r, munn: '', kg: boxText(kg) };
  if (to === 'Munn') return { ...r, munn: boxText(kg / KG_PER_MUNN), kg: '' };
  const whole = Math.floor(kg / KG_PER_MUNN + 1e-9);
  return { ...r, munn: whole ? String(whole) : '', kg: boxText(kg - whole * KG_PER_MUNN) };
}

/** "450 kg" or "11.25 munn", in the unit it is typed in. */
export const shownWeight = (kg: number, unit: WeightUnit, t: (text: string) => string) => (unit === 'Kg' ? `${num(kg)} ${t('kg')}` : `${munn(kg)} ${t('munn')}`);
