import type { Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import type { WeightUnit } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import RateSheet, { type Sharing } from './rate_sheet';
import { toPickup, type Purchase } from './stock_rows';
import WeightRow, { RateText } from './weight_row';

interface Props extends Sharing { row: Purchase; name: string; workshop?: Person; unit: WeightUnit; added: boolean; onChange: (row: Purchase) => void; onRemove: (row: Purchase) => void }

/** One purchase of a stock in; its rate opens the rate, how it is paid and whose its profit is. */
export default function PurchaseRow({ row, name, workshop, unit, added, percent, partner, owed, onChange, onRemove }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const { kg, rate } = toPickup(row, unit, workshop);
  const paid = row.pay === 'Part' ? t('Part cash') : row.pay === 'Cash' && !row.cash ? t('Cash') : undefined;
  const whose = percent === undefined ? undefined : percent > 0 ? `${percent}%` : t('Mine');
  return <WeightRow row={row} name={name} unit={unit} added={added} onChange={onChange} onRemove={onRemove}>
    {can('SeeRates') && <RateSheet name={name} row={row} workshop={workshop} unit={unit} onDone={onChange} percent={percent} partner={partner} owed={owed}
      component={({ open }) => <RateText id={row.id} rate={rate} missing={rate <= 0 && kg > 0} more={[paid, whose].filter(Boolean).join(' · ')} onClick={open} />} />}
  </WeightRow>;
}
