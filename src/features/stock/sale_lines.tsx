import { munn, num, rs, rsMinus } from '../../data/format';
import { rentShare, sourceName } from '../../data/model';
import { dropBill, isPriced, truckBill, truckLetGo, truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What a truck cost, as on Stock in, then the bill and what is left of it, before any partner gets his share. */
export function CostLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const { sawdust, costs, whole: profit, collected } = truckMoney(truck);
  const rent = rentShare(truck.rent, truck.rentBy);
  const letGo = truckLetGo(truck);
  return <>
    {truck.pickups.length
      ? truck.pickups.map((p, i) => <div key={i}><Line label={t(sourceName(p, byId))} value={rs(collected[i]!.bill)} /><p className="text-[0.8125rem] text-muted"><bdi>{munn(p.kg)} {t('munn')} × {rs(p.rate)}</bdi></p></div>)
      : <Line label={t('Cost of sawdust')} value={rs(sawdust)} />}
    {truck.collectCost > 0 && <Line label={t('Labour, rickshaw')} value={rs(truck.collectCost)} />}
    {truck.loadingLabour > 0 && <Line label={t('Loading labour')} value={rs(truck.loadingLabour)} />}
    {rent > 0 && <Line label={t('Truck rent')} value={rs(rent)} />}
    {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
    <div className="border-t border-line pt-2.5"><Line label={t('Total cost')} value={rs(sawdust + costs)} /></div>
    <Line label={t('Bill')} value={rs(truckBill(truck))} />
    {letGo > 0 && <Line label={t('Let go')} value={`− ${rs(letGo)}`} tone="bad" />}
    <Result label={t(profit >= 0 ? 'Profit' : 'Loss')} value={rs(profit)} tone={profit >= 0 ? 'good' : 'bad'} />
  </>;
}

/** For the bottom bar of Send truck: what it cost, as on Stock in, then what each buyer pays, and what is left. */
export default function SaleLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { sawdust, costs, sale, whole, collected, shares, profit } = truckMoney(truck);
  const seesProfit = can('SeeProfit');
  const priced = isPriced(truck);
  const rent = rentShare(truck.rent, truck.rentBy);
  const under = 'text-[0.8125rem] text-muted';
  return <>
    <Line label={t('Total weight')} value={`${num(truck.kg)} ${t('kg')} = ${munn(truck.kg)} ${t('munn')}`} />
    {seesProfit && <>
      {truck.pickups.length
        ? truck.pickups.map((p, i) => <div key={i}><Line label={t(sourceName(p, byId))} value={rs(collected[i]!.bill)} /><p className={under}><bdi>{munn(p.kg)} {t('munn')} × {rs(p.rate)}</bdi></p></div>)
        : <Line label={t('Cost of sawdust')} value={rs(sawdust)} />}
      {truck.collectCost > 0 && <Line label={t('Labour, rickshaw')} value={rs(truck.collectCost)} />}
      {truck.loadingLabour > 0 && <Line label={t('Loading labour')} value={rs(truck.loadingLabour)} />}
      {rent > 0 && <Line label={t('Truck rent')} value={rs(rent)} />}
      {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
      <div className="border-t border-line pt-2.5"><Line label={t('Total cost')} value={rs(sawdust + costs)} /></div>
    </>}
    {truck.drops.map((d, i) => <div key={i}>
      <Line label={byId.get(d.buyerId)?.name ?? t('Buyer')} value={d.rate > 0 ? rs(dropBill(d)) : t('Add rate')} />
      <p className={under}><bdi>{munn(d.kg)} {t('munn')}{d.rate > 0 && ` × ${rs(d.rate)}`}{d.less > 0 && ` − ${rs(d.less)}`}</bdi></p>
    </div>)}
    {priced && (!seesProfit || truck.drops.length > 1) && <Line strong label={t('Sale')} value={rs(sale)} />}
    {priced && seesProfit && <>
      <Result label={t(whole >= 0 ? 'Profit' : 'Loss')} value={rs(whole)} tone={whole >= 0 ? 'good' : 'bad'} />
      {!truck.pickups.length && shares.map((s) => <Line key={s.partnerId + s.percent} label={`${byId.get(s.partnerId)?.name ?? t('Partner')} ${t('gets')} ${s.percent}%`} value={`− ${rs(s.amount)}`} />)}
      {!truck.pickups.length && shares.length > 0 && <Line strong label={t('You keep')} value={rsMinus(profit)} />}
    </>}
  </>;
}
