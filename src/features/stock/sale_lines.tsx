import { munnAndKg, num, rs, rsMinus } from '../../data/format';
import { pickupBill, rentShare, sourceName } from '../../data/model';
import { allBack, backKg, dropBill, isPriced, stockKg, truckBill, truckLetGo, truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What the sawdust cost: your own stock, then each workshop. */
export function SawdustLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const { stockSent, back } = truckMoney(truck);
  const own = stockKg(truck);
  const line = (key: string, label: string, value: string, under: string) => <div key={key}><Line label={label} value={value} /><p className="text-[0.8125rem] text-muted"><bdi>{under}</bdi></p></div>;
  return <>
    {own > 0 && line('stock', t('My stock'), rs(stockSent), munnAndKg(own, t) + (truck.parts.length ? '' : ` × ${rs(truck.avgCostPerMunn)}`))}
    {truck.pickups.map((p, i) => line(String(i), t(sourceName(p, byId)), rs(pickupBill(p)), `${munnAndKg(p.kg, t)} × ${rs(p.rate)}`))}
    {back > 0 && line('back', t('Came back'), `− ${rs(back)}`, munnAndKg(backKg(truck), t))}
  </>;
}

/** Everything spent on bringing it to the buyer. */
function SpentLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const labour = truck.collectCost + truck.loadingLabour;
  const rent = rentShare(truck.rent, truck.rentBy);
  return <>
    {labour > 0 && <Line label={t('Labour, rickshaw')} value={rs(labour)} />}
    {rent > 0 && <Line label={t('Truck rent')} value={rs(rent)} />}
    {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
    {(truck.returned?.rent ?? 0) > 0 && <Line label={t('Return rent')} value={rs(truck.returned!.rent)} />}
  </>;
}

/** What a truck cost, as on Stock in, then the bill and what is left of it, before any partner gets his share. */
export function CostLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { sawdust, costs, whole } = truckMoney(truck);
  const letGo = truckLetGo(truck);
  const result = <Result label={t(whole >= 0 ? 'Profit' : 'Loss')} value={rs(whole)} tone={whole >= 0 ? 'good' : 'bad'} />;
  // Nothing was sold: all that is left are the costs of the way.
  if (allBack(truck)) return <><SpentLines truck={truck} />{result}</>;
  return <>
    <SawdustLines truck={truck} />
    <SpentLines truck={truck} />
    <div className="border-t border-line pt-2.5"><Line label={t('Total cost')} value={rs(sawdust + costs)} /></div>
    <Line label={t('Bill')} value={rs(truckBill(truck))} />
    {letGo > 0 && <Line label={t('Let go')} value={`− ${rs(letGo)}`} tone="bad" />}
    {result}
  </>;
}

/** For the bottom bar of Send truck: what it cost, as on Stock in, then what each buyer pays, and what is left. */
export default function SaleLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { sawdust, costs, sale, whole, shares, profit } = truckMoney(truck);
  const seesProfit = can('SeeProfit');
  const priced = isPriced(truck);
  return <>
    <Line label={t('Total weight')} value={`${num(truck.kg)} ${t('kg')} = ${munnAndKg(truck.kg, t)}`} />
    {seesProfit && <>
      <SawdustLines truck={truck} />
      <SpentLines truck={truck} />
      <div className="border-t border-line pt-2.5"><Line label={t('Total cost')} value={rs(sawdust + costs)} /></div>
    </>}
    {truck.drops.map((d, i) => <div key={i}>
      <Line label={byId.get(d.buyerId)?.name ?? t('Buyer')} value={d.rate > 0 ? rs(dropBill(d)) : t('Add rate')} />
      <p className="text-[0.8125rem] text-muted"><bdi>{munnAndKg(d.kg, t)}{d.rate > 0 && ` × ${rs(d.rate)}`}{d.less > 0 && ` − ${rs(d.less)}`}</bdi></p>
    </div>)}
    {priced && (!seesProfit || truck.drops.length > 1) && <Line strong label={t('Sale')} value={rs(sale)} />}
    {priced && seesProfit && <>
      <Result label={t(whole >= 0 ? 'Profit' : 'Loss')} value={rs(whole)} tone={whole >= 0 ? 'good' : 'bad'} />
      {shares.map((s) => <Line key={s.role + s.partnerId + s.percent} label={`${byId.get(s.partnerId)?.name ?? t('Partner')} ${t('gets')} ${s.percent}%`} value={`− ${rs(s.amount)}`} />)}
      {shares.length > 0 && <Line strong label={t('You keep')} value={rsMinus(profit)} />}
    </>}
  </>;
}
