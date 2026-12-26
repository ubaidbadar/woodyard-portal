import { useLanguage } from '../../i18n/language';
import { useWorkspace } from '../workspace/workspace';
import DropRate from './drop_rate';
import { RateText } from './weight_row';

/** The price per munn to your own business; all it does is divide the profit with a partner. `kg` is what is shared. */
export default function InsidePrice({ kg, rate, onDone }: { kg: number; rate: number; onDone: (rate: string) => void }) {
  const { t } = useLanguage();
  const { business } = useWorkspace();
  const label = t('Price to my business');
  return <div className="flex items-center justify-between gap-3 text-sm"><span className="text-body">{label}</span>
    <DropRate name={label} kg={kg} rate={rate} usual={business.insideRate} onDone={onDone} component={({ open }) => <RateText id="inside" rate={rate} missing={rate <= 0 && kg > 0} onClick={open} />} />
  </div>;
}
