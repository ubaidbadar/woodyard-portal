import { munn, num, rs } from '../../data/format';
import { cashPaid, isDirect, onAccount, pickupBill, sum, type Cost, type Person, type Pickup } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';

interface Props { pickups: Pickup[]; people: Map<string, Person>; wages: number[]; costs: Cost[]; total: number }

/** How the total is made up: each purchase, the cash, the wages and the other costs. */
export default function TotalLines({ pickups, people, wages, costs, total }: Props) {
  const { t } = useLanguage();
  const kg = sum(pickups, (p) => p.kg);
  const cashNow = sum(pickups, cashPaid);
  const later = sum(pickups.filter(isDirect), onAccount);
  return <div className="space-y-2.5">
    <Line label={t('Total weight')} value={`${num(kg)} ${t('kg')} = ${munn(kg)} ${t('munn')}`} />
    {pickups.map((p, i) => <div key={i}>
      <Line label={people.get(p.workshopId)?.name ?? (p.seller || t('Bought with cash'))} value={rs(pickupBill(p))} />
      <p className="text-[0.8125rem] text-muted"><bdi>{munn(p.kg)} {t('munn')} × {rs(p.rate)}</bdi></p>
    </div>)}
    {cashNow > 0 && <Line label={t('Paid in cash now')} value={rs(cashNow)} />}
    {later > 0 && <Line label={t('To pay later')} value={rs(later)} tone="bad" />}
    {wages.length > 0 && <Line label={`${t('Labour wages, unpaid')} (${wages.length})`} value={rs(sum(wages, (w) => w))} />}
    {wages.length > 1 && <p className="text-[0.8125rem] text-muted">{t('Weight is shared equally between them.')}</p>}
    {costs.map((c, i) => <Line key={i} label={t(c.label)} value={rs(c.amount)} />)}
    <Result label={t('Total cost')} value={rs(total)} />
  </div>;
}
