import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowDownToLine, ArrowLeftRight, Banknote, Bell, Camera, Check, FileText, ReceiptText, Truck, type LucideIcon } from 'lucide-react';
import { dayTitle, int, minutes, munn, rs, rsMinus, today } from '../../data/format';
import { advanceLeft, owedByMe, sum, type Entry, type Permission } from '../../data/model';
import { seenFrom, toEntry } from '../../data/read';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import { EntryTable } from '../records/entry_parts';
import Page from '../shared/page';
import { Empty, Face, Metric, Notice, Panel, QueryState } from '../shared/parts';
import useWaitingEntries from '../workspace/waiting_entries';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';

const actions: { to: string; label: string; icon: LucideIcon; needs: Permission }[] = [
  { to: '/stock-in', label: 'Stock in', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', icon: Truck, needs: 'SendTrucks' },
  { to: '/money-in', label: 'Payment', icon: Banknote, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', icon: ReceiptText, needs: 'AddExpenses' },
  { to: '/move-stock', label: 'Move', icon: ArrowLeftRight, needs: 'MoveStock' },
];

/** Green card: a title, all the stock in munn and kg, then what belongs under it. */
function StockCard({ title, kg, children }: { title: string; kg: number; children: ReactNode }) {
  const { t } = useLanguage();
  return <section className="banner" aria-label={title}>
    <div className="flex items-start justify-between gap-3"><p className="text-sm">{title}</p><span className="amount rounded-pill bg-on-accent/20 px-3 py-1.5 text-[0.8125rem]">= {int(kg)} kg</span></div>
    <p className="amount flex items-baseline gap-2 text-4xl font-extrabold tracking-tight tab:text-5xl">{munn(kg)} <span className="text-base font-semibold tracking-normal">{t('munn')}</span></p>
    {children}
  </section>;
}

/** Several warehouses: how the stock is split between the warehouses. */
function AllStock() {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const list = [...warehouses].sort((a, b) => b.stockKg - a.stockKg);
  const total = sum(list, (w) => Math.max(0, w.stockKg));
  const shades = ['bg-on-accent', 'bg-on-accent/65', 'bg-on-accent/40', 'bg-on-accent/25'];
  return <StockCard title={t('Total sawdust in stock')} kg={total}>
    <div className="mt-4 flex h-2.5 gap-[3px] overflow-hidden rounded-pill bg-on-accent/15" aria-hidden="true">
      {total > 0 && list.filter((w) => w.stockKg > 0).map((w, i) => <span key={w.id} className={shades[Math.min(i, 3)]} style={{ width: `${(w.stockKg / total) * 100}%` }} />)}
    </div>
    <ul className="mt-3.5 grid grid-cols-3 gap-2">
      {list.slice(0, 6).map((w, i) => <li key={w.id} className="min-w-0"><Link to={`/warehouses/${w.id}`} className="block hover:underline">
        <span className="block truncate text-sm"><span aria-hidden="true" className={`me-1.5 inline-block size-2 rounded-full ${shades[Math.min(i, 3)]}`} />{w.city || w.name}</span>
        <span className="amount text-lg">{munn(w.stockKg)}</span></Link></li>)}
    </ul>
  </StockCard>;
}

/** One warehouse: what came in and went out of it today. */
function OneStock({ entries }: { entries?: Entry[] }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const w = warehouses[0];
  const moved = (entries ?? []).filter((e) => e.status !== 'Cancelled').map((e) => seenFrom(e, w?.id ?? ''));
  const box = (label: string, kg: number, sign: string) => <div className="rounded-control border border-on-accent/35 px-3.5 py-2"><p className="text-[0.8125rem]">{t(label)}</p><p className="text-lg font-bold">{entries ? <><span className="amount">{kg ? sign + munn(kg) : '0'}</span> {t('munn')}</> : <span className="amount opacity-60">…</span>}</p></div>;
  return <StockCard title={w ? `${t('Sawdust in')} ${w.name || w.city}` : t('Total sawdust in stock')} kg={Math.max(0, w?.stockKg ?? 0)}>
    <div className="mt-4 grid grid-cols-2 gap-3">
      {box('Came in today', sum(moved.filter((e) => e.weightKg > 0), (e) => e.weightKg), '+')}
      {box('Went out today', -sum(moved.filter((e) => e.weightKg < 0), (e) => e.weightKg), '')}
    </div>
  </StockCard>;
}

export default function Home() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const online = useOnline();
  const waiting = useWaitingEntries().length;
  const workspace = useWorkspace();
  const { business, warehouses, people, everyone, me, can, mine } = workspace;
  const day = today();
  const entries = useRecords('entries', toEntry, { where: [['day', '==', day]] });
  const arrival = (useLocation().state as { justSetUp?: boolean } | null)?.justSetUp;
  // Said once: the address forgets it, so a reload does not say it again.
  const [justSetUp] = useState(arrival);
  useEffect(() => { if (arrival) void navigate('/', { replace: true, state: null }); }, [arrival, navigate]);

  const buyers = people.filter((p) => p.type === 'Buyer' && p.balance > 0).sort((a, b) => b.balance - a.balance);
  const money = can('SeeMoneyTotals') || can('SeeAdvance') || can('SeeBuyerBalances');
  const balances = can('SeeAdvance') || can('SeeBuyerBalances') ? '/balances' : undefined;
  const quick = actions.filter((action) => can(action.needs) && (action.to !== '/move-stock' || workspace.everyWarehouse.length > 1)).slice(0, 4);
  const more = (to: string, label: string) => <Link to={to} className="text-[0.8125rem] font-bold text-accent hover:underline">{t(label)}</Link>;
  return <Page title={t('Home')} phoneTitle={business.name} subtitle={dayTitle(day)} phoneSubtitle={dayTitle(day)} home menu={[
    { label: t('Slips and photos'), icon: Camera, onClick: () => void navigate('/slips') }, { label: t('Reminders'), icon: Bell, onClick: () => void navigate('/reminders') }]}>
    {!online && <Notice tone="wait" title={waiting ? `${t('No internet.')} ${waiting} ${t('waiting')}.` : t('No internet.')}>{t('Everything is saved here. It is sent by itself when the internet is back.')} {waiting > 0 && <Link to="/waiting" className="font-bold text-accent">{t('See waiting entries')}</Link>}</Notice>}
    {justSetUp && <Notice title={t('You are ready.')}>{t('Start with your first stock in.')}</Notice>}
    <div className={`grid gap-3 tab:gap-4 ${money ? 'desk:grid-cols-[1.35fr_1fr]' : ''}`}>{warehouses.length !== 1 ? <AllStock /> : <OneStock entries={entries.data} />}{money && <div className="grid grid-cols-2 gap-2.5 *:content-center tab:gap-3">
      <Metric label={t('Cash in hand')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash, rsMinus)} tone={business.cash < 0 ? 'bad' : undefined} to={can('SeeMoneyTotals') ? '/day-book' : undefined} />
      <Metric label={t('Advance given')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, (p) => Math.max(0, advanceLeft(p))))} to={balances} />
      <Metric label={t('To take (buyers)')} value={moneyFor(workspace, 'SeeBuyerBalances', sum(buyers, (p) => p.balance))} tone="good" to={balances} />
      <Metric label={t('To give (wages, rent)')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, owedByMe))} tone="bad" to={balances} />
    </div>}</div>
    {quick.length > 0 && <nav aria-label={t('New entry')} className="grid grid-cols-4 gap-2 tab:auto-cols-fr tab:grid-flow-col tab:grid-cols-none tab:gap-4">
      {quick.map((action) => <Link key={action.to} to={action.to} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-card bg-surface p-1 text-center text-[0.8125rem] leading-tight font-semibold text-ink shadow-card transition-colors hover:bg-tint tab:aspect-auto tab:flex-row tab:gap-2.5 tab:rounded-pill tab:py-4 tab:text-[0.9375rem] tab:font-bold">
        <action.icon aria-hidden="true" className="size-[1.375rem] text-accent tab:size-5" />{t(action.label)}
      </Link>)}
    </nav>}
    {me.role !== 'Owner' && !money && <Notice title={t('Some things are hidden for your role.')}>{t('The owner decides who can see money, balances and other warehouses.')}</Notice>}
    <div className={`grid items-start gap-3 *:min-w-0 tab:gap-4 ${can('SeeBuyerBalances') ? 'desk:grid-cols-[1.35fr_1fr]' : ''}`}>
      <Panel title={t('Today')} action={more('/day-book', 'Day book')}>
        <QueryState query={entries} shape="lines">{(all) => all.some(mine) ? <EntryTable entries={all.filter(mine).sort((a, b) => minutes(b.time) - minutes(a.time)).slice(0, 8)} /> : <Empty icon={FileText} title={t('Nothing added yet today')} text={t('Stock in, trucks and payments of today show here.')} />}</QueryState>
      </Panel>
      {can('SeeBuyerBalances') && <Panel className={buyers.length ? '' : 'max-tab:hidden'} title={t('Buyers who owe you')} action={more('/balances', 'All balances')}>
        {buyers.length === 0 ? <Empty icon={Check} title={t('Nobody owes you')} text={t('When you send a truck, the buyer shows here until they pay.')} /> : <table className="table">
          <thead><tr><th>{t('Buyer')}</th><th className="end">{t('Still to take')}</th></tr></thead>
          <tbody>{buyers.slice(0, 6).map((p) => <tr key={p.id}>
            <td><Link to={`/people/${p.id}`} className="flex items-center gap-3"><Face name={p.name} photo={p.photo} /><span className="min-w-0"><span className="block font-semibold text-ink">{p.name}</span><span className="sub">{p.city}</span></span></Link></td>
            <td className="end"><span className="amount good">{rs(p.balance)}</span></td>
          </tr>)}</tbody>
        </table>}
      </Panel>}
    </div>
  </Page>;
}
