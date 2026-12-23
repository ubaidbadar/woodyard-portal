import { Link, useNavigate } from 'react-router';
import { Bell, Check, Share2 } from 'lucide-react';
import { fullDay, int, rs, rsMinus, today } from '../../data/format';
import { advanceLeft, owedByMe, sum, typeLabel, type Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import Page from '../shared/page';
import { Bar, Empty, Face, Metric, Panel } from '../shared/parts';
import { WhatsAppText } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

/** Who owes whom: buyers to collect from, people to pay, and advances still out. */
export default function Balances() {
  const { t } = useLanguage();
  const navigate = useNavigate();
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
  const text = [`Balances ${fullDay(today())}`, ...(seeBuyers ? ['', `To take: ${rs(sum(buyers, (p) => p.balance))}`, ...buyers.map((p) => `• ${p.name} · ${rs(p.balance)}`)] : []),
    ...(seeAdvance ? ['', `To give: ${rs(sum(toGive, owedByMe))}`, ...toGive.map((p) => `• ${p.name} · ${rs(owedByMe(p))}`), '', `Advance out: ${rs(sum(advances, advanceLeft))}`, ...advances.map((p) => `• ${p.name} · ${rs(advanceLeft(p))}`)] : [])].join('\n');
  return <Modal title={t('Share balances')} component={({ open }) => <Page title={t('Balances')} subtitle={t('Who owes you and whom you owe')} menu={[
    { label: t('Reminders'), icon: Bell, onClick: () => void navigate('/reminders') }, { label: t('Share on WhatsApp'), icon: Share2, onClick: open }]}>
    <div className="grid grid-cols-2 gap-3 tab:grid-cols-3">
      {seeBuyers && <div className="max-tab:col-span-2"><Metric label={t('To take from buyers')} value={rs(sum(buyers, (p) => p.balance))} tone="good" note={`${t('Sold')} ${rs(sum(buyers, (p) => p.sold))} · ${t('Received')} ${rs(sum(buyers, (p) => p.received))}${earlier ? ` · ${t('Earlier balance')} ${rsMinus(earlier)}` : ''}`} /></div>}
      {seeAdvance && <><Metric label={t('Advance out')} value={rs(sum(advances, advanceLeft))} /><Metric label={t('To give')} value={rs(sum(toGive, owedByMe))} tone="bad" /></>}
    </div>
    <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.6fr_1fr_1fr]">
      {seeBuyers && <Panel title={t('To take')} action={<span className="text-[0.8125rem] text-muted">{t('Green bar = received')}</span>}>
        {buyers.length === 0 ? <Empty icon={Check} title={t('Nobody owes you')} text={t('When you send a truck, the buyer shows here until they pay.')} /> : <table className="table">
          <thead><tr><th>{t('Buyer')}</th><th className="end max-tab:hidden">{t('Sold')}</th><th className="end max-tab:hidden">{t('Received')}</th><th className="end">{t('Still to take')}</th></tr></thead>
          <tbody>{buyers.map((p) => <tr key={p.id}>
            <td><Link to={link(p)} className="flex items-center gap-3"><Face name={p.name} photo={p.photo} /><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{p.name}</span><span className="sub">{p.city}</span><span className="mt-1 block tab:hidden"><Bar part={p.sold ? p.received / p.sold : 0} /></span></span></Link></td>
            <td className="end max-tab:hidden"><span className="amount font-normal">{int(p.sold)}</span></td>
            <td className="end max-tab:hidden"><span className="amount font-normal">{int(p.received)}</span><Bar part={p.sold ? p.received / p.sold : 0} /></td>
            <td className="end whitespace-nowrap"><span className="amount good">{rs(p.balance)}</span></td>
          </tr>)}</tbody>
          <tfoot className="max-tab:hidden"><tr><td>{t('Total')}</td><td className="end"><span className="amount">{int(sum(buyers, (p) => p.sold))}</span></td><td className="end"><span className="amount">{int(sum(buyers, (p) => p.received))}</span></td><td className="end"><span className="amount">{rs(sum(buyers, (p) => p.balance))}</span></td></tr></tfoot>
        </table>}
      </Panel>}
      {seeAdvance && <Panel title={t('To give')} action={can('AddMoney') && <Link to="/wages" className="btn btn-primary">{t('Pay wages')}</Link>}>
        {toGive.length + rents.length === 0 && <Empty icon={Check} title={t('You owe nobody')} text={t('Wages, rent and unpaid bills show here.')} />}
        {toGive.length + rents.length > 0 && <Owed head={['Who', 'Amount']} rows={[
          ...toGive.map((p) => ({ id: p.id, to: can('AddMoney') ? (p.type === 'Labourer' ? `/wages/${p.id}` : `/money-out?person=${p.id}`) : link(p), name: p.name, note: `${t(typeLabel[p.type])} · ${p.city}`, amount: owedByMe(p), tone: 'bad' })),
          ...rents.map((w) => ({ id: w.id, to: can('AddExpenses') ? '/expense' : `/warehouses/${w.id}`, name: w.name, note: t('Monthly rent · reminder, not in total'), amount: w.rent, tone: 'text-muted' }))]} />}
      </Panel>}
      {seeAdvance && <Panel title={t('Advance out')}>
        {advances.length === 0 ? <Empty icon={Check} title={t('No advance given out')} />
          : <Owed head={['With', 'Left']} rows={advances.map((p) => ({ id: p.id, to: link(p), name: p.name, note: p.type === 'Labourer' ? t('Cut when you pay wages') : p.city, amount: advanceLeft(p), tone: 'text-ink' }))} />}
      </Panel>}
    </div>
  </Page>}><WhatsAppText text={text} /></Modal>;
}

function Owed({ head, rows }: { head: [string, string]; rows: { id: string; to: string; name: string; note: string; amount: number; tone: string }[] }) {
  const { t } = useLanguage();
  return <table className="table">
    <thead><tr><th>{t(head[0])}</th><th className="end">{t(head[1])}</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.id}><td><Link to={r.to} className="group block"><span className="block font-semibold text-ink group-hover:text-accent">{r.name}</span><span className="sub">{r.note}</span></Link></td><td className="end"><span className={`amount ${r.tone}`}>{rs(r.amount)}</span></td></tr>)}</tbody>
  </table>;
}
