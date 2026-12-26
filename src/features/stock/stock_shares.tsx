import { munn, rs, rsMinus } from '../../data/format';
import { pickupBill, sourceName } from '../../data/model';
import type { Share } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** What each partner gets of a stock in, and how it is worked out: only the workshops he shares, with their part of the labour. */
export default function StockShares({ shares, card = 'border border-line' }: { shares: Share[]; /** A card on a page; on a sheet, which is white already, only its edge. */ card?: string }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  return shares.map((s) => {
    const name = byId.get(s.partnerId)?.name ?? t('Partner');
    return <section key={s.partnerId} className={`space-y-2.5 rounded-card p-4 ${card}`}>
      <h3 className="text-[0.9375rem] font-bold text-ink"><bdi>{name}</bdi>, {t('collecting partner')}</h3>
      <div>
        <Line label={t('Price to my business')} value={rs(s.inside)} />
        <p className="text-[0.8125rem] text-muted"><bdi>{munn(s.kg)} {t('munn')} × {rs(s.insideRate)}</bdi></p>
      </div>
      {s.pickups.map((p, i) => <Line key={i} label={t('Paid to {name}').replace('{name}', t(sourceName(p, byId)))} value={`− ${rs(pickupBill(p))}`} />)}
      {s.labour > 0 && <Line label={t('Labour, rickshaw')} value={`− ${rs(s.labour)}`} />}
      <Line label={t(s.profit < 0 ? 'Loss' : 'Profit')} value={rs(s.profit)} />
      <div className="space-y-2.5 border-t border-line pt-2.5">
        <Line strong label={`${name} ${t('gets')} ${s.percent}%`} value={rs(s.amount)} tone="text-accent" />
        {/* A loss is all yours, whatever he shares. */}
        <Line strong label={s.profit < 0 ? t('You') : `${t('You keep')} ${100 - s.percent}%`} value={rsMinus(s.profit - s.amount)} tone={s.profit < 0 ? 'bad' : undefined} />
      </div>
    </section>;
  });
}
