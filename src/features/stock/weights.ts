import { munn, num } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import { weightKg, type WeightUnit } from '../shared/fields';

/** The weight boxes of one row. */
export interface WeightCells { id: string; munn: string; kg: string }

/** The same weights in another unit: 2 munn becomes 80 kg and back. */
export function inUnit<T extends WeightCells>(r: T, from: WeightUnit, to: WeightUnit): T {
  const kg = weightKg({ ...r, unit: from });
  if (to === 'Kg') return { ...r, munn: '', kg: kg ? num(kg) : '' };
  if (to === 'Munn') return { ...r, munn: kg ? num(kg / KG_PER_MUNN) : '', kg: '' };
  const whole = Math.floor(kg / KG_PER_MUNN + 1e-9);
  const rest = kg - whole * KG_PER_MUNN;
  return { ...r, munn: whole ? String(whole) : '', kg: rest > 0.005 ? num(rest) : '' };
}

/** "450 kg" or "11.25 munn", in the unit it is typed in. */
export const shownWeight = (kg: number, unit: WeightUnit, t: (text: string) => string) => (unit === 'Kg' ? `${num(kg)} ${t('kg')}` : `${munn(kg)} ${t('munn')}`);
