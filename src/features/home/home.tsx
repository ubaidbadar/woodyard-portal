import { Link, useLocation } from 'react-router';
import { ArrowDownToLine, Check, FileText, Receipt, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { dayTitle, int, minutes, munn, rs, rsMinus, today } from '../../data/format';
import { advanceLeft, owedByMe, sum, type Permission } from '../../data/model';
import { toEntry } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { EntryTable } from '../records/entry_parts';
import Page from '../shared/page';
import { Empty, Face, Metric, Notice, Panel, QueryState } from '../shared/parts';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';
import Setup from './setup';

const actions: { to: string; label: string; icon: LucideIcon; needs: Permission }[] = [
  { to: '/stock-in', label: 'Stock in', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', icon: Truck, needs: 'SendTrucks' },
  { to: '/payment', label: 'Payment', icon: Wallet, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', icon: Receipt, needs: 'AddExpenses' },
];

/** All stock in munn and kg, and how it is split between the warehouses. */
export function StockBanner() {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const list = warehouses.filter((w) => w.stockKg > 0).sort((a, b) => b.stockKg - a.stockKg);
  const total = sum(list, (w) => w.stockKg);
  const shades = ['bg-on-accent', 'bg-on-accent/65', 'bg-on-accent/40', 'bg-on-accent/25'];
  return <section className="banner" aria-label={t('Total sawdust in stock')}>
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm">{t('Total sawdust in stock')}</p>
      <span className="amount rounded-pill bg-on-accent/20 px-3 py-1.5 text-[0.8125rem]">= {int(total)} kg</span>
    </div>
    <p className="amount flex items-baseline gap-2 text-4xl font-extrabold tracking-tight tab:text-5xl">{munn(total)} <span className="text-base">{t('munn')}</span></p>
    <div className="mt-5 flex h-3 gap-0.5 overflow-hidden rounded-pill bg-on-accent/15" aria-hidden="true">
      {list.map((w, i) => <span key={w.id} className={shades[Math.min(i, 3)]} style={{ width: `${(w.stockKg / total) * 100}%` }} />)}
    </div>
    <ul className="mt-4 grid grid-cols-3 gap-3">
      {warehouses.length === 0 ? null : [...list, ...warehouses.filter((w) => w.stockKg <= 0)].slice(0, 6).map((w, i) => <li key={w.id} className="min-w-0">
        <Link to={`/warehouses/${w.id}`} className="block truncate text-sm"><span aria-hidden="true" className={`me-1.5 inline-block size-2 rounded-full ${shades[Math.min(i, 3)]}`} />{w.city || w.name}</Link>
        <span className="amount text-lg">{munn(w.stockKg)}</span>
      </li>)}
    </ul>
  </section>;
}

export default function Home() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { business, settingUp, people, everyone, me, can } = workspace;
  const day = today();
  const entries = useRecords('entries', toEntry, { where: [['day', '==', day]] });
  // The address still has the setup step for the moment before the setup has sent the owner here.
  const { search, state } = useLocation();
  const justSetUp = search.includes('step=') || (state as { justSetUp?: boolean } | null)?.justSetUp;
  if (settingUp) return <Setup />;

  const buyers = people.filter((p) => p.type === 'Buyer' && p.balance > 0).sort((a, b) => b.balance - a.balance);
  const money = can('SeeMoneyTotals') || can('SeeAdvance') || can('SeeBuyerBalances');
  const quick = actions.filter((action) => can(action.needs));
  const cards = <div className="grid grid-cols-2 gap-3">
    <Metric label={t('Cash in hand')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash, rsMinus)} tone={business.cash < 0 ? 'bad' : undefined} />
    <Metric label={t('Advance given')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, (p) => Math.max(0, advanceLeft(p))))} />
    <Metric label={t('To take (buyers)')} value={moneyFor(workspace, 'SeeBuyerBalances', sum(buyers, (p) => p.balance))} tone="good" />
    <Metric label={t('To give (wages, rent)')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, owedByMe))} tone="bad" />
  </div>;
  return <Page title={t('Home')} phoneTitle={business.name} subtitle={dayTitle(day)} home>
    {justSetUp && <Notice><strong>{t('You are ready.')}</strong> {t('Start with your first stock in.')}</Notice>}
    <div className={`grid gap-4 ${money ? 'desk:grid-cols-[1.35fr_1fr]' : ''}`}><StockBanner />{money && cards}</div>
    {quick.length > 0 && <nav aria-label={t('New entry')} className="grid grid-cols-4 gap-2.5 tab:gap-4">
      {quick.map((action) => <Link key={action.to} to={action.to} className="flex flex-col items-center justify-center gap-1.5 rounded-card bg-surface px-1 py-3 text-center text-xs font-bold text-ink shadow-card transition-colors hover:bg-tint tab:flex-row tab:gap-2.5 tab:rounded-pill tab:py-4 tab:text-[0.9375rem]">
        <action.icon aria-hidden="true" className="size-5 text-accent" />{t(action.label)}
      </Link>)}
    </nav>}
    {me.role !== 'Owner' && !money && <Notice>{t('Some things are hidden for you.')} {t('The owner decides who can see money, balances and other warehouses.')}</Notice>}
    <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.35fr_1fr]">
      <Panel title={t('Today')} action={<Link to="/day-book" className="text-sm font-bold text-accent">{t('Day book')}</Link>}>
        <QueryState query={entries}>{(list) => list.length ? <EntryTable entries={[...list].sort((a, b) => minutes(b.time) - minutes(a.time)).slice(0, 8)} /> : <Empty icon={FileText} title={t('No entries')} text={t('Nothing was added on this day.')} />}</QueryState>
      </Panel>
      {can('SeeBuyerBalances') && <Panel title={t('Buyers who owe you')} action={<Link to="/balances" className="text-sm font-bold text-accent">{t('All balances')}</Link>}>
        {buyers.length === 0 ? <Empty icon={Check} title={t('Nobody owes you')} text={t('When you send a truck, the buyer shows here until they pay.')} /> : buyers.slice(0, 6).map((p) => <Link key={p.id} to={`/people/${p.id}`} className="row">
          <Face name={p.name} photo={p.photo} />
          <span className="min-w-0 flex-1"><span className="block truncate font-bold text-ink">{p.name}</span><span className="sub">{p.city}</span></span>
          <span className="amount good text-sm">{rs(p.balance)}</span>
        </Link>)}
      </Panel>}
    </div>
    {everyone.length === 0 && <Empty icon={Users} title={t('No people yet')} />}
  </Page>;
}
