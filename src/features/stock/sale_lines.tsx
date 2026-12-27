import { munn, num, rs, rsMinus } from '../../data/format';
import { rentShare, sourceName } from '../../data/model';
import { dropBill, truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What a truck cost and what is left of the sale, before any partner gets his share. */
export function CostLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { sawdust, whole: profit, collected } = truckMoney(truck);
  const rent = rentShare(truck.rent, truck.rentBy);
  const minus = (amount: number) => `− ${rs(amount)}`;
  return <>
    {/* Each workshop of a truck filled at them, as on Stock in. */}
    {can('SeeProfit') && truck.pickups.map((p, i) => <div key={i}><Line label={t(sourceName(p, byId))} value={rs(collected[i]!.bill)} /><p className="text-[0.8125rem] text-muted"><bdi>{munn(p.kg)} {t('munn')} × {rs(p.rate)}</bdi></p></div>)}
    {can('SeeProfit') && <Line label={t('Cost of sawdust')} value={minus(sawdust)} />}
    {truck.collectCost > 0 && <Line label={t('Labour, rickshaw')} value={minus(truck.collectCost)} />}
    {truck.loadingLabour > 0 && <Line label={t('Loading labour')} value={minus(truck.loadingLabour)} />}
    {rent > 0 && <Line label={t('Truck rent')} value={minus(rent)} />}
    {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={minus(c.amount)} />)}
    {can('SeeProfit') && <Result label={t(profit >= 0 ? 'Profit' : 'Loss')} value={rs(profit)} tone={profit >= 0 ? 'good' : 'bad'} />}
  </>;
}

/** How the sale is made up, for the bottom bar of Send truck. */
export default function SaleLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { shares, profit } = truckMoney(truck);
  return <>
    <Line label={t('Total weight')} value={`${num(truck.kg)} ${t('kg')} = ${munn(truck.kg)} ${t('munn')}`} />
    {truck.drops.map((d, i) => <div key={i}><Line label={byId.get(d.buyerId)?.name ?? t('Buyer')} value={rs(dropBill(d))} /><p className="text-[0.8125rem] text-muted"><bdi>{munn(d.kg)} {t('munn')} × {rs(d.rate)}{d.less > 0 && ` − ${rs(d.less)}`}</bdi></p></div>)}
    <Line label={t('Sale')} value={rs(truckMoney(truck).sale)} strong />
    <CostLines truck={truck} />
    {can('SeeProfit') && !truck.pickups.length && shares.map((s) => <Line key={s.partnerId + s.percent} label={`${byId.get(s.partnerId)?.name ?? t('Partner')} ${t('gets')} ${s.percent}%`} value={`− ${rs(s.amount)}`} />)}
    {can('SeeProfit') && !truck.pickups.length && shares.length > 0 && <Line strong label={t('You keep')} value={rsMinus(profit)} />}
  </>;
}
