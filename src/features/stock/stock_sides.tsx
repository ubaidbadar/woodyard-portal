import { munn, rs, rsMinus } from '../../data/format';
import { truckMoney, type TruckFigures } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Result } from '../shared/form_layout';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What each part of the sawdust brought: the partner's, with his share, and yours. `paid` says what the buyer's side of it is. */
export default function StockSides({ truck, paid }: { truck: TruckFigures; paid: string }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const { stockSides, profit } = truckMoney(truck);
  const several = stockSides.length > 1;
  return <>
    {stockSides.map(({ part, taking, profit: made, share, kept }, i) => {
      const name = part.partnerId ? byId.get(part.partnerId)?.name ?? t('Partner') : '';
      return <div key={i} className="space-y-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
        {(several || name) && <h3 className="text-[0.9375rem] font-bold text-ink">{name ? <>{t('With')} <bdi>{name}</bdi></> : t('Mine')}, {munn(part.kg)} {t('munn')}</h3>}
        <Line label={paid} value={rs(taking)} />
        <Line label={t('Workshop and labour')} value={`− ${rs(part.cost)}`} />
        {name && <Line label={`${name} ${t('gets')} ${part.percent}%`} value={rs(share)} tone="text-accent" />}
        <Line strong label={name && made >= 0 ? `${t('You keep')} ${100 - part.percent}%` : t('You keep')} value={rsMinus(kept)} tone={kept < 0 ? 'bad' : undefined} />
      </div>;
    })}
    {several && <Result label={t('You keep in total')} value={rsMinus(profit)} tone={profit < 0 ? 'bad' : undefined} />}
  </>;
}
