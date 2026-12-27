import { munnAndKg, rs, weightChange } from '../../data/format';
import { sum, type Truck } from '../../data/model';
import { factoryKg, isWeighed, truckBill, truckLetGo } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import Received from './received';

/** How many trucks went, what they were sold for, and how much of that is received, let go and left. */
export default function TruckTotals({ trucks, paid }: { trucks: Truck[]; paid: Map<string, number> }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const bill = sum(trucks, truckBill);
  const figure = (label: string, value: string, note: string | false, tone = 'text-ink') => <p className="min-w-0 text-[0.8125rem] text-muted">
    <span>{t(label)}</span><b className={`amount block text-start text-[1.375rem] leading-snug font-extrabold ${tone}`}>{value}</b>{note}
  </p>;
  return <Card className="space-y-3.5">
    <div className="grid grid-cols-2 gap-3">
      {figure('Sent', `${trucks.length} ${t(trucks.length === 1 ? 'truck' : 'trucks')}`, munnAndKg(sum(trucks, (x) => x.kg), t), 'text-accent')}
      {figure('Total sale', can('SeeRates') ? rs(bill) : HIDDEN, trucks.some(isWeighed) && `${weightChange(sum(trucks, (x) => factoryKg(x) - x.kg), t)} ${t('at factory')}`)}
    </div>
    {can('SeeRates') && can('SeeBuyerBalances') && <Received bill={bill} received={sum(trucks, (x) => paid.get(x.id) ?? 0)} letGo={sum(trucks, truckLetGo)} />}
  </Card>;
}
