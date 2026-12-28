import { munn, rs, rsMinus } from '../../data/format';
import { pickupBill, rentShare, sourceName, sum } from '../../data/model';
import { dropBill, pickedKg, stockKg, truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** Who gets what of a truck: you, then each partner. */
export function ShareLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const { shares, profit } = truckMoney(truck);
  return <>
    <Line strong label={t('You')} value={rsMinus(profit)} tone={profit >= 0 ? 'good' : 'bad'} />
    {shares.map((s) => <Line key={s.role + s.partnerId} strong label={`${byId.get(s.partnerId)?.name ?? t('Partner')}, ${t(s.role === 'Collect' ? 'collecting' : 'supply')}`} value={rs(s.amount)} />)}
  </>;
}

/** How it is worked out: collecting up to the inside price, then supply from there to the buyer. Your own stock on the same truck stands apart. */
export function SideLines({ truck }: { truck: TruckFigures }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const money = truckMoney(truck);
  const at = `${t('at')} ${rs(truck.insideRate)}`;
  const weight = (kg: number) => `${munn(kg)} ${t('munn')}`;
  const rent = rentShare(truck.rent, truck.rentBy);
  const own = stockKg(truck);
  const cameBack = sum(money.collected, (c) => pickupBill(c.pickup) - c.bill);
  const end = (profit: number) => <Result label={t(profit >= 0 ? 'Profit' : 'Loss')} value={rs(profit)} tone={profit >= 0 ? undefined : 'bad'} />;
  return <>
    <h2 className="h5">{t('Collecting')}</h2>
    {truck.pickups.map((p, i) => <Line key={i} label={`${t(sourceName(p, byId))} · ${weight(p.kg)} ${t('at')} ${rs(p.rate)}`} value={rs(pickupBill(p))} />)}
    {cameBack > 0 && <Line label={t('Came back')} value={`− ${rs(cameBack)}`} />}
    {truck.collectCost > 0 && <Line label={t('Labour, rickshaw')} value={rs(truck.collectCost)} />}
    <Line label={`${t('Given')} ${at}`} value={rs(money.inside)} />
    {end(money.collectProfit)}
    <h2 className="h5 pt-3">{t('Supply')}</h2>
    <Line label={`${t('Taken')} ${at}`} value={rs(money.inside)} />
    {own > 0 ? <Line label={`${t('Sale, less truck costs')} · ${weight(pickedKg(truck))}`} value={rsMinus(money.pickedTaking)} /> : <>
    {truck.loadingLabour > 0 && <Line label={t('Labour, rickshaw')} value={rs(truck.loadingLabour)} />}
    {rent > 0 && <Line label={t('Truck rent')} value={rs(rent)} />}
    {truck.otherCosts.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
    {money.backRent > 0 && <Line label={t('Return rent')} value={rs(money.backRent)} />}
    {truck.drops.map((d, i) => <Line key={i} label={`${t('Sold')} ${t('at')} ${rs(d.rate)}${d.less > 0 ? ` − ${rs(d.less)}` : ''}`} value={rs(dropBill(d))} />)}
    </>}
    {sum(truck.drops, (d) => d.kg) > 0 && end(money.supply)}
    {own > 0 && <>
      <h2 className="h5 pt-3">{t('My stock')}</h2>
      <Line label={`${t('Sale, less truck costs')} · ${weight(own)}`} value={rsMinus(money.stockTaking)} />
      <Line label={t('Cost of sawdust')} value={rs(money.stockCost)} />
      {end(money.stockTaking - money.stockCost)}
    </>}
  </>;
}
