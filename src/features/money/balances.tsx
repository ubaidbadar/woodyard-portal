import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { int, rs, rsMinus } from '../../data/format';
import { advanceLeft, owedByMe, sum, typeLabel, type Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Bar, Empty, Face, Metric, Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** Who owes whom: buyers to collect from, people to pay, and advances still out. */
export default function Balances() {
  const { t } = useLanguage();
  const { people, warehouses, can } = useWorkspace();
  const seeBuyers = can('SeeBuyerBalances');
  const seeAdvance = can('SeeAdvance');
  const buyers = people.filter((p) => p.type === 'Buyer' && p.balance > 0).sort((a, b) => b.balance - a.balance);
  const toGive = people.filter((p) => owedByMe(p) > 0).sort((a, b) => owedByMe(b) - owedByMe(a));
  const advances = people.filter((p) => (p.type === 'Workshop' || p.type === 'Labourer') && advanceLeft(p) > 0).sort((a, b) => advanceLeft(b) - advanceLeft(a));
  const rents = warehouses.filter((w) => w.rent > 0);
  // What a buyer owed before the app, so sold minus received still adds up.
  const earlier = sum(buyers, (p) => p.balance - (p.sold - p.received));
  const link = (p: Person) => `/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`;
  return <Page title={t('Balances')} subtitle={t('Who owes you and whom you owe')}>
    <div className="grid grid-cols-2 gap-3 tab:grid-cols-3">
      {seeBuyers && <div className="max-tab:col-span-2"><Metric label={t('To take from buyers')} value={rs(sum(buyers, (p) => p.balance))} tone="good" note={`${t('Sold')} ${rs(sum(buyers, (p) => p.sold))} · ${t('Received')} ${rs(sum(buyers, (p) => p.received))}${earlier ? ` · ${t('Earlier balance')} ${rsMinus(earlier)}` : ''}`} /></div>}
      {seeAdvance && <><Metric label={t('Advance out')} value={rs(sum(advances, advanceLeft))} /><Metric label={t('To give')} value={rs(sum(toGive, owedByMe))} tone="bad" /></>}
    </div>
    <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.6fr_1fr_1fr]">
      {seeBuyers && <Panel title={t('To take')} action={<span className="text-[0.8125rem] text-muted">{t('Green bar = received')}</span>}>
        {buyers.length === 0 ? <Empty icon={Check} title={t('Nobody owes you')} text={t('When you send a truck, the buyer shows here until they pay.')} /> : <table className="table">
          <thead><tr><th>{t('Buyer')}</th><th className="end max-tab:hidden">{t('Sold')}</th><th className="end max-tab:hidden">{t('Received')}</th><th className="end">{t('Still to take')}</th></tr></thead>
          <tbody>{buyers.map((p) => <tr key={p.id}>
            <td><Link to={link(p)} className="flex items-center gap-3"><Face name={p.name} photo={p.photo} /><span className="min-w-0 flex-1"><span className="block font-bold text-ink">{p.name}</span><span className="sub">{p.city}</span><span className="mt-1 block tab:hidden"><Bar part={p.sold ? p.received / p.sold : 0} /></span></span></Link></td>
            <td className="end max-tab:hidden"><span className="amount font-normal">{int(p.sold)}</span></td>
            <td className="end max-tab:hidden"><span className="amount font-normal">{int(p.received)}</span><Bar part={p.sold ? p.received / p.sold : 0} /></td>
            <td className="end whitespace-nowrap"><span className="amount good">{rs(p.balance)}</span></td>
          </tr>)}</tbody>
          <tfoot className="max-tab:hidden"><tr><td>{t('Total')}</td><td className="end"><span className="amount">{int(sum(buyers, (p) => p.sold))}</span></td><td className="end"><span className="amount">{int(sum(buyers, (p) => p.received))}</span></td><td className="end"><span className="amount">{rs(sum(buyers, (p) => p.balance))}</span></td></tr></tfoot>
        </table>}
      </Panel>}
      {seeAdvance && <Panel title={t('To give')} action={can('AddMoney') && <Link to="/wages" className="btn btn-primary">{t('Pay wages')}</Link>}>
        {toGive.length + rents.length === 0 && <Empty icon={Check} title={t('You owe nobody')} text={t('Wages, rent and unpaid bills show here.')} />}
        {toGive.map((p) => <Link key={p.id} className="row" to={can('AddMoney') ? (p.type === 'Labourer' ? `/wages/${p.id}` : `/payment?person=${p.id}`) : link(p)}>
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{p.name}</span><span className="sub">{t(typeLabel[p.type])} · {p.city}</span></span><span className="amount bad text-sm">{rs(owedByMe(p))}</span>
        </Link>)}
        {rents.map((w) => <Link key={w.id} className="row" to={can('AddExpenses') ? '/expense' : `/warehouses/${w.id}`}>
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{w.name}</span><span className="sub">{t('Monthly rent · reminder, not in total')}</span></span><span className="amount text-sm text-muted">{rs(w.rent)}</span>
        </Link>)}
      </Panel>}
      {seeAdvance && <Panel title={t('Advance out')}>
        {advances.length === 0 && <Empty icon={Check} title={t('No advance given out')} />}
        {advances.map((p) => <Link key={p.id} className="row" to={link(p)}>
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{p.name}</span><span className="sub">{p.type === 'Labourer' ? t('Cut when you pay wages') : p.city}</span></span><span className="amount text-sm text-ink">{rs(advanceLeft(p))}</span>
        </Link>)}
      </Panel>}
    </div>
  </Page>;
}
