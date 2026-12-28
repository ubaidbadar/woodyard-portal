import { munnAndKg, num, rs, rsMinus } from '../../data/format';
import { pickupBill, rentShare, sourceName } from '../../data/model';
import { allBack, backKg, dropBill, isPriced, stockKg, truckBill, truckLetGo, truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What the sawdust cost: your own stock, then each workshop. */
function SawdustLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const { stockSent, back } = truckMoney(truck);
  const own = stockKg(truck);
  return <>
    {own > 0 && <Line label={t('My stock')} value={rs(stockSent)} under={munnAndKg(own, t) + (truck.parts.length ? '' : ` × ${rs(truck.avgCostPerMunn)}`)} />}
    {truck.pickups.map((p, i) => <Line key={i} label={t(sourceName(p, byId))} value={rs(pickupBill(p))} under={`${munnAndKg(p.kg, t)} × ${rs(p.rate)}`} />)}
    {back > 0 && <Line label={t('Came back')} value={`− ${rs(back)}`} under={munnAndKg(backKg(truck), t)} />}
  </>;
}

/** Everything spent on bringing it to the buyer. The labour of `collecting` it counts with it, unless that is told apart. */
export function SpentLines({ truck, collecting = true }: { truck: TruckFigures; collecting?: boolean }) {
  const { t } = useLanguage();
  const labour = truck.loadingLabour + (collecting ? truck.collectCost : 0);
  const rent = rentShare(truck.rent, truck.rentBy);
  return <>
    {labour > 0 && <Line label={t('Labour, rickshaw')} value={rs(labour)} />}
    {rent > 0 && <Line label={t('Truck rent')} value={rs(rent)} />}
    {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
    {(truck.returned?.rent ?? 0) > 0 && <Line label={t('Return rent')} value={rs(truck.returned!.rent)} />}
  </>;
}

/** The profit or the loss at the end of a sum; `part` of a bigger one is not green yet. */
export function ProfitResult({ value, part }: { value: number; part?: boolean }) {
  const { t } = useLanguage();
  return <Result label={t(value >= 0 ? 'Profit' : 'Loss')} value={rs(value)} tone={value < 0 ? 'bad' : part ? undefined : 'good'} />;
}

/** The sawdust, bringing it to the buyer, and both together. */
function AllCosts({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { sawdust, costs } = truckMoney(truck);
  return <>
    <SawdustLines truck={truck} />
    <SpentLines truck={truck} />
    <div className="border-t border-line pt-2.5"><Line label={t('Total cost')} value={rs(sawdust + costs)} /></div>
  </>;
}

/** What a truck cost, as on Stock in, then the bill and what is left of it, before any partner gets his share. */
export function CostLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const letGo = truckLetGo(truck);
  const result = <ProfitResult value={truckMoney(truck).whole} />;
  // Nothing was sold: all that is left are the costs of the way.
  if (allBack(truck)) return <><SpentLines truck={truck} />{result}</>;
  return <>
    <AllCosts truck={truck} />
    <Line label={t('Bill')} value={rs(truckBill(truck))} />
    {letGo > 0 && <Line label={t('Let go')} value={`− ${rs(letGo)}`} tone="bad" />}
    {result}
  </>;
}

/** For the bottom bar of Send truck: what it cost, as on Stock in, then what each buyer pays, and what is left. */
export default function SaleLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const { sale, whole, shares, profit } = truckMoney(truck);
  const seesProfit = can('SeeProfit');
  const priced = isPriced(truck);
  return <>
    <Line label={t('Total weight')} value={`${num(truck.kg)} ${t('kg')} = ${munnAndKg(truck.kg, t)}`} />
    {seesProfit && <AllCosts truck={truck} />}
    {truck.drops.map((d, i) => <Line key={i} label={byId.get(d.buyerId)?.name ?? t('Buyer')} value={d.rate > 0 ? rs(dropBill(d)) : t('Add rate')}
      under={munnAndKg(d.kg, t) + (d.rate > 0 ? ` × ${rs(d.rate)}` : '') + (d.less > 0 ? ` − ${rs(d.less)}` : '')} />)}
    {priced && (!seesProfit || truck.drops.length > 1) && <Line strong label={t('Sale')} value={rs(sale)} />}
    {priced && seesProfit && <>
      <ProfitResult value={whole} />
      {shares.map((s) => <Line key={s.role + s.partnerId + s.percent} label={`${byId.get(s.partnerId)?.name ?? t('Partner')} ${t('gets')} ${s.percent}%`} value={`− ${rs(s.amount)}`} />)}
      {shares.length > 0 && <Line strong label={t('You keep')} value={rsMinus(profit)} />}
    </>}
  </>;
}
