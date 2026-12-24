import { Trash2 } from 'lucide-react';
import { rs } from '../../data/format';
import type { Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { NumberField, type WeightUnit } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import RateSheet from './rate_sheet';
import { toPickup, type Purchase } from './stock_rows';

interface Props {
  row: Purchase;
  workshop?: Person;
  unit: WeightUnit;
  /** Just added: its weight box takes the cursor. */
  added: boolean;
  onChange: (row: Purchase) => void;
  onRemove: (name: string) => void;
}

/** One purchase: the name, its rate as a small text button, the weight box, and the bin that takes it away. */
export default function PurchaseRow({ row, workshop, unit, added, onChange, onRemove }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const name = row.cash ? t('Bought with cash') : workshop?.name ?? '';
  const { kg, rate } = toPickup(row, unit, workshop);
  const paid = row.pay === 'Part' ? t('Part cash') : row.pay === 'Cash' && !row.cash ? t('Cash') : '';
  const both = unit === 'Mixed';
  const box = (field: 'munn' | 'kg', label: string, focus: boolean) => <div className={both ? 'w-16 tab:w-24' : 'w-24 tab:w-32'}>
    <NumberField aria-label={`${name}, ${label}`} placeholder={both ? label : '0'} autoFocus={added && focus} className={both ? 'px-2!' : ''} value={row[field]} onText={(text) => onChange({ ...row, [field]: text })} />
  </div>;

  return <div className="flex items-center gap-2 border-b border-line py-2.5 first:pt-0">
    <div className="min-w-0 flex-1">
      <p className="truncate font-semibold text-ink"><bdi>{name}</bdi></p>
      {can('SeeRates') && <RateSheet name={name} row={row} workshop={workshop} unit={unit} onDone={onChange}
        component={({ open }) => <button type="button" data-rate={row.id} onClick={open} className={`min-h-8 cursor-pointer text-start text-[0.8125rem] font-semibold ${rate <= 0 && kg > 0 ? 'bad' : 'text-accent'}`}>
          {[rate > 0 ? `${rs(rate)} ${t('per munn')}` : t('Add rate'), paid].filter(Boolean).join(' · ')}
        </button>} />}
    </div>
    {unit !== 'Kg' && box('munn', t('Munn'), true)}
    {unit !== 'Munn' && box('kg', t('Kg'), unit === 'Kg')}
    <button type="button" className="btn btn-ghost btn-icon -me-2 shrink-0 text-muted" aria-label={`${t('Remove')} ${name}`} title={t('Remove')} onClick={() => onRemove(name)}><Trash2 aria-hidden="true" /></button>
  </div>;
}
