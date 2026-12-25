import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { format, parseISO } from 'date-fns';
import { ArrowDownToLine, ArrowLeftRight, Banknote, Bell, FileText, ReceiptText, Search, Truck, type LucideIcon } from 'lucide-react';
import { int, minutes, munn, rsMinus, today } from '../../data/format';
import { advanceLeft, owedByMe, sum, type Entry, type Permission } from '../../data/model';
import { seenFrom } from '../../data/read';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import { EntryRows } from '../records/entry_parts';
import Page from '../shared/page';
import { Empty, Metric, Notice, Panel, QueryState } from '../shared/parts';
import BusinessMark from '../workspace/business_mark';
import SyncState from '../workspace/sync_state';
import useWaitingEntries from '../workspace/waiting_entries';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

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
    <p className="amount flex items-baseline gap-2 text-4xl font-extrabold tracking-tight">{munn(kg)} <span className="text-base font-semibold tracking-normal">{t('munn')}</span></p>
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
  const entries = useEntries({ where: [['day', '==', day]] });
  const arrival = (useLocation().state as { justSetUp?: boolean } | null)?.justSetUp;
  // Said once: the address forgets it, so a reload does not say it again.
  const [justSetUp] = useState(arrival);
  useEffect(() => { if (arrival) void navigate('/', { replace: true, state: null }); }, [arrival, navigate]);

  const money = can('SeeMoneyTotals') || can('SeeAdvance') || can('SeeBuyerBalances');
  const quick = actions.filter((action) => can(action.needs) && (action.to !== '/move-stock' || workspace.everyWarehouse.length > 1)).slice(0, 4);
  const list = entries.data?.filter(mine).sort((a, b) => minutes(b.time) - minutes(a.time));
  const icon = (to: string, label: string, Icon: LucideIcon) => <Link to={to} className="btn btn-icon head-icon" aria-label={t(label)} title={t(label)}><Icon aria-hidden="true" /></Link>;
  return <Page title={t('Home')} heading={business.name} lead={<BusinessMark />} subtitle={<span className="inline-flex flex-wrap items-center gap-x-1.5">{format(parseISO(day), 'EEEE, d MMM')}<SyncState quiet /></span>}
    actions={<>{icon('/search', 'Search', Search)}{icon('/reminders', 'Reminders', Bell)}</>}>
    {!online && <Notice tone="wait" title={waiting ? `${t('No internet.')} ${waiting} ${t('waiting')}.` : t('No internet.')}>{t('Everything is saved here. It is sent by itself when the internet is back.')} {waiting > 0 && <Link to="/waiting" className="font-bold text-accent">{t('See waiting entries')}</Link>}</Notice>}
    {justSetUp && <Notice title={t('You are ready.')}>{t('Start with your first stock in.')}</Notice>}
    {warehouses.length !== 1 ? <AllStock /> : <OneStock entries={entries.data} />}
    {money && <div className="grid grid-cols-2 gap-2.5">
      <Metric label={t('Cash in hand')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash, rsMinus)} tone={business.cash < 0 ? 'bad' : undefined} to={can('SeeMoneyTotals') ? '/day-book' : undefined} />
      <Metric label={t('Advance given')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, (p) => Math.max(0, advanceLeft(p))))} tone="text-accent" to={can('SeeAdvance') ? '/balances?tab=advance' : undefined} />
      <Metric label={t('To take (buyers)')} value={moneyFor(workspace, 'SeeBuyerBalances', sum(people, (p) => (p.type === 'Buyer' ? Math.max(0, p.balance) : 0)))} tone="good" to={can('SeeBuyerBalances') ? '/balances?tab=take' : undefined} />
      <Metric label={t('To give (wages, rent)')} value={moneyFor(workspace, 'SeeAdvance', sum(everyone, owedByMe))} tone="bad" to={can('SeeAdvance') ? '/balances?tab=give' : undefined} />
    </div>}
    {quick.length > 0 && <nav aria-label={t('New entry')} className="grid grid-cols-4 gap-2">
      {quick.map((action) => <Link key={action.to} to={action.to} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-card bg-surface p-1 text-center text-[0.8125rem] leading-tight font-semibold text-ink shadow-card transition-colors hover:bg-tint">
        <action.icon aria-hidden="true" className="size-[1.375rem] text-accent" />{t(action.label)}
      </Link>)}
    </nav>}
    {me.role !== 'Owner' && !money && <Notice title={t('Some things are hidden for your role.')}>{t('The owner decides who can see money, balances and other warehouses.')}</Notice>}
    <h2 className="section"><span>{t('Today')}</span><Link to="/day-book" className="text-[0.8125rem] font-bold text-accent hover:underline">{t('Day book')}</Link></h2>
    <QueryState query={{ ...entries, data: list }} shape="rows">{(all) => all.length ? <Panel className="py-1.5!"><EntryRows entries={all.slice(0, 5)} /></Panel> : <Empty icon={FileText} title={t('Nothing added yet today')} text={t('Stock in, trucks and payments of today show here.')} />}</QueryState>
  </Page>;
}
