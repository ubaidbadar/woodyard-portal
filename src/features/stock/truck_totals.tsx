import { munnAndKg, rs, weightChange } from '../../data/format';
import { sum, type Truck } from '../../data/model';
import { factoryKg, isWeighed, truckBill, truckLetGo } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { Figure } from '../shared/parts';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import Received from './received';

/** How many trucks went, what they were sold for, and how much of that is received, let go and left. */
export default function TruckTotals({ trucks, paid }: { trucks: Truck[]; paid: Map<string, number> }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const bill = sum(trucks, truckBill);
  return <Card className="space-y-3.5">
    <div className="grid grid-cols-2 gap-3">
      <Figure label={t('Sent')} value={`${trucks.length} ${t(trucks.length === 1 ? 'truck' : 'trucks')}`} note={munnAndKg(sum(trucks, (x) => x.kg), t)} tone="text-accent" />
      <Figure label={t('Total sale')} value={can('SeeRates') ? rs(bill) : HIDDEN} note={trucks.some(isWeighed) && `${weightChange(sum(trucks, (x) => factoryKg(x) - x.kg), t)} ${t('at factory')}`} />
    </div>
    {can('SeeRates') && can('SeeBuyerBalances') && <Received bill={bill} received={sum(trucks, (x) => paid.get(x.id) ?? 0)} letGo={sum(trucks, truckLetGo)} />}
  </Card>;
}
