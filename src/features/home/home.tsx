import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { format, parseISO } from 'date-fns';
import { ArrowDownToLine, ArrowLeftRight, Banknote, Bell, ChevronDown, FileText, Plus, ReceiptText, Search, Truck, type LucideIcon } from 'lucide-react';
import { int, minutes, munn, rsMinus, today } from '../../data/format';
import { owners, type Owners } from '../../data/lots';
import { advanceLeft, owedByMe, sum, type Entry, type Permission } from '../../data/model';
import { seenFrom } from '../../data/read';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import { EntryRows } from '../records/entry_parts';
import Page from '../shared/page';
import { choices } from '../shared/pick_menu';
import SplitBar, { Dot } from '../shared/split_bar';
import { DropdownMenu } from '../../ui';
import { Empty, Metric, Notice, Panel, QueryState } from '../shared/parts';
import BusinessMark from '../workspace/business_mark';
import SyncState from '../workspace/sync_state';
import useWaitingEntries from '../workspace/waiting_entries';
import { isCollector, moneyFor, useEntries, useLots, useWorkspace } from '../workspace/workspace';
import IconButton from '../shared/icon_button';
import BannerOwners from './banner_owners';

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
function AllStock({ whose }: { whose?: Owners }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const list = [...warehouses].sort((a, b) => b.stockKg - a.stockKg);
  const total = sum(list, (w) => Math.max(0, w.stockKg));
  const shades = ['bg-on-accent', 'bg-on-accent/65', 'bg-on-accent/40', 'bg-on-accent/25'];
  return <StockCard title={t('Total sawdust in stock')} kg={total}>
    <SplitBar className="mt-4 bg-on-accent/15" parts={list.map((w, i) => [shades[Math.min(i, 3)]!, w.stockKg])} />
    <ul className="mt-3.5 grid grid-cols-3 gap-2">
      {list.slice(0, 6).map((w, i) => <li key={w.id} className="min-w-0"><Link to={`/warehouses/${w.id}`} className="block hover:underline">
        <span className="block truncate text-sm"><Dot look={shades[Math.min(i, 3)]!} />{w.city || w.name}</span>
        <span className="amount text-lg">{munn(w.stockKg)}</span></Link></li>)}
    </ul>
    {whose && <BannerOwners owners={whose} />}
  </StockCard>;
}

/** One warehouse: what came in and went out of it today, and whose it is. */
function OneStock({ entries, whose }: { entries?: Entry[]; whose?: Owners }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const w = warehouses[0];
  const moved = (entries ?? []).filter((e) => e.status !== 'Cancelled').map((e) => seenFrom(e, w?.id ?? ''));
  const box = (label: string, kg: number, sign: string) => <div className="rounded-control border border-on-accent/35 px-3.5 py-2"><p className="text-[0.8125rem]">{t(label)}</p><p className="text-lg font-bold">{entries ? <><span className="amount">{kg ? sign + munn(kg) : '0'}</span> {t('munn')}</> : <span className="amount opacity-60">…</span>}</p></div>;
  return <StockCard title={w ? `${t('Sawdust in')} ${w.name || w.city}` : t('Total sawdust in stock')} kg={Math.max(0, w?.stockKg ?? 0)}>
    {/* Two boxes with 0 only push down what is worth reading. */}
    {(!whose || moved.some((e) => e.weightKg !== 0)) && <div className="mt-4 grid grid-cols-2 gap-3">
      {box('Came in today', sum(moved.filter((e) => e.weightKg > 0), (e) => e.weightKg), '+')}
      {box('Went out today', -sum(moved.filter((e) => e.weightKg < 0), (e) => e.weightKg), '')}
    </div>}
    {whose && <BannerOwners owners={whose} />}
  </StockCard>;
}

/** The business's name, and for an owner the way to the others: a press on it opens the list, where one more can be added. */
function BusinessMenu() {
  const { t } = useLanguage();
  const { business, businesses, me, openBusiness, addBusiness } = useWorkspace();
  if (me.role !== 'Owner' && businesses.length < 2) return business.name;
  const items = [...choices(businesses.map((b) => [b.id, b.name] as const), business.id, (id) => { if (id !== business.id) openBusiness(id); }), { label: t('Add business'), icon: Plus, iconEnd: true, onClick: addBusiness }];
  return <DropdownMenu label={t('Switch business')} align="start" items={items} trigger={(props) => <button type="button" className="flex max-w-full cursor-pointer items-center gap-1 text-start" {...props}>
    <span className="truncate">{business.name}</span><ChevronDown aria-hidden="true" className="shrink-0 text-muted" />
  </button>} />;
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
  const arrival = (useLocation().state as { justSetUp?: string } | null)?.justSetUp;
  // Said once: the address forgets it, so a reload does not say it again.
  const [justSetUp] = useState(arrival === business.id);
  useEffect(() => { if (arrival) void navigate('/', { replace: true, state: null }); }, [arrival, navigate]);

  // Whose the stock is matters when someone collects with you and some of it is shared.
  const lots = useLots(!can('SeeProfit') || !everyone.some(isCollector)).data;
  const each = lots && owners(lots, warehouses);
  const whose = each && each.shared.kg > 0.001 ? each : undefined;

  const money = can('SeeMoneyTotals') || can('SeeAdvance') || can('SeeBuyerBalances');
  const quick = actions.filter((action) => can(action.needs) && (action.to !== '/move-stock' || workspace.everyWarehouse.length > 1)).slice(0, 4);
  const list = entries.data?.filter(mine).sort((a, b) => minutes(b.time) - minutes(a.time));
  const icon = (to: string, label: string, Icon: LucideIcon) => <IconButton icon={Icon} to={to} label={t(label)} />;
  return <Page title={t('Home')} heading={<BusinessMenu />} lead={<BusinessMark />} subtitle={<span className="inline-flex flex-wrap items-center gap-x-1.5">{format(parseISO(day), 'EEEE, d MMM')}<SyncState quiet /></span>}
    actions={<>{icon('/search', 'Search', Search)}{icon('/reminders', 'Reminders', Bell)}</>}>
    {!online && <Notice tone="wait" title={waiting ? `${t('No internet.')} ${waiting} ${t('waiting')}.` : t('No internet.')}>{t('Everything is saved here. It is sent by itself when the internet is back.')} {waiting > 0 && <Link to="/waiting" className="font-bold text-accent">{t('See waiting entries')}</Link>}</Notice>}
    {justSetUp && <Notice title={t('You are ready.')}>{t('Start with your first stock in.')}</Notice>}
    {warehouses.length !== 1 ? <AllStock whose={whose} /> : <OneStock entries={entries.data} whose={whose} />}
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
