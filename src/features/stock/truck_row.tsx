import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { dayMonth, munnAndKg, rs, weightChange } from '../../data/format';
import { sum, type Truck } from '../../data/model';
import { dropBill, factoryKg, isFinished, isWeighed, truckTo } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { EndFigure, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

/** The day in a circle, or a tick once it is finished; who it went to and the weight; at the end the bill and what is left of it. `month`: the rows are of several months. */
export default function TruckRow({ truck, paid, month }: { truck: Truck; paid: number; month: boolean }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { open } = usePane();
  const done = isFinished(truck, paid);
  const sale = sum(truck.drops, dropBill);
  const left = sale - paid;
  const [day, name] = dayMonth(truck.day).split(' ');
  const state = isWeighed(truck) ? weightChange(factoryKg(truck) - truck.kg, t) : truck.step !== 'Delivered' && t('On road');
  const seen = can('SeeRates') && can('SeeBuyerBalances');
  return <Link to={`/trucks/${truck.id}`} replace={open.startsWith('/trucks/')} className="row" aria-current={open === `/trucks/${truck.id}` || undefined}>
    {done ? <span className="icon-tile bg-action text-on-accent"><Check aria-hidden="true" /></span>
      : <time dateTime={truck.day} className={`icon-tile flex-col leading-none font-bold ${month ? 'text-sm' : 'text-base'}`}>{day}{month && <span className="text-[0.625rem]">{name}</span>}</time>}
    <RowText title={<bdi>{truckTo(truck, byId)}</bdi>} detail={<bdi>{[done && dayMonth(truck.day), munnAndKg(factoryKg(truck), t), !done && state].filter(Boolean).join(' · ')}</bdi>} />
    <EndFigure value={can('SeeRates') ? rs(sale) : HIDDEN} note={done ? <span className="text-accent">{t('Completed')}</span> : seen && (left > 0 ? <span className="bad">{t('Left')} <span className="amount">{rs(left)}</span></span> : <span className="text-accent">{t('Paid')}</span>)} />
  </Link>;
}
