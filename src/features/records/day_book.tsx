import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, FileText, Printer, Search, type LucideIcon } from 'lucide-react';
import { isDay, minutes, plural, rs, rsMinus, shiftDay, today } from '../../data/format';
import { sum, type Entry, type EntryKind, type PayMethod } from '../../data/model';
import { matchEntries } from '../../data/lists';
import { monthRange, rangeTitle } from '../../data/reports';
import { ID } from '../../hooks/useCollection';
import { useLanguage } from '../../i18n/language';
import { Chips, Select } from '../../ui';
import { DateField, Group, TextField } from '../shared/fields';
import Filters, { ActiveFilters, FilterButton } from '../shared/filters';
import Page from '../shared/page';
import { Empty, Panel, QueryState } from '../shared/parts';
import { useEntries, useRecords, useWorkspace } from '../workspace/workspace';
import { EntryRows } from './entry_parts';
import { flip } from '../../utils/flip';

const methods: PayMethod[] = ['Cash', 'Bank', 'JazzCash'];
const kinds = [['StockIn', 'Stock in'], ['Truck', 'Truck sold'], ['MoneyIn', 'Money in'], ['MoneyOut', 'Money out'], ['Wages', 'Wages'], ['Expense', 'Expense'], ['Advance', 'Advance'], ['Move', 'Move stock'], ['Correction', 'Correct stock']] as const satisfies readonly (readonly [EntryKind, string])[];
const noFilters = { kinds: [] as EntryKind[], person: '', warehouse: '', by: '', cancelled: true };
const dayPattern = (text: string | null, fallback: string) => (text && isDay(text) && text <= today() ? text : fallback);

/** Every entry of a day, or of several days, with the cash before and after. The days are in the address. */
export default function DayBook() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const { business, can, people, warehouses, mine } = useWorkspace();
  const now = today();
  const from = dayPattern(params.get('day'), now);
  const until = dayPattern(params.get('to'), from);
  const to = until < from ? from : until;
  const oneDay = from === to;
  const go = (first: string, last = first) => setParams({ ...(first === now && last === now ? {} : { day: first }), ...(first === last ? {} : { to: last }) }, { replace: true });
  const [method, setMethod] = useState<PayMethod | 'All'>('All');
  const [filter, setFilter] = useState(noFilters);
  const query = useEntries({ where: [['day', '>=', from], ['day', '<=', to]] });
  const days = useRecords('days', (d) => { const x = d as { id: string; moneyIn?: number; moneyOut?: number }; return { id: x.id, in: x.moneyIn ?? 0, out: x.moneyOut ?? 0 }; }, { where: [[ID, '>=', from]] });
  const money = can('SeeMoneyTotals');
  // Closing = cash now, minus what came in and went out after these days.
  const these = (days.data ?? []).filter((d) => d.id <= to);
  const came = sum(these, (d) => d.in);
  const went = sum(these, (d) => d.out);
  const closing = business.cash - sum((days.data ?? []).filter((d) => d.id > to), (d) => d.in - d.out);
  const all = (query.data ?? []).filter(mine).sort((a, b) => a.day.localeCompare(b.day) || minutes(a.time) - minutes(b.time));
  const fits = (e: Entry) => (method === 'All' || e.method === method || e.detail.toLowerCase().includes(method.toLowerCase()))
    && (!filter.kinds.length || filter.kinds.includes(e.kind)) && (!filter.person || e.personIds.includes(filter.person))
    && (!filter.warehouse || e.warehouseId === filter.warehouse || e.toWarehouseId === filter.warehouse) && (!filter.by || e.by === filter.by) && (filter.cancelled || e.status !== 'Cancelled');
  const shown = all.filter(fits);
  const paidBy = new Set(all.map((e) => e.method).filter(Boolean));
  const adders = [...new Set(all.map((e) => e.by).filter(Boolean))].sort();
  const flipKind = (kind: EntryKind) => setFilter({ ...filter, kinds: flip(filter.kinds, kind) });
  const clear = () => { setFilter(noFilters); setMethod('All'); };
  const active = [
    ...filter.kinds.map((kind) => ({ label: t(kinds.find(([k]) => k === kind)![1]), remove: () => flipKind(kind) })),
    ...(filter.person ? [{ label: people.find((p) => p.id === filter.person)?.name ?? '', remove: () => setFilter({ ...filter, person: '' }) }] : []),
    ...(filter.warehouse ? [{ label: warehouses.find((w) => w.id === filter.warehouse)?.name ?? '', remove: () => setFilter({ ...filter, warehouse: '' }) }] : []),
    ...(filter.by ? [{ label: filter.by, remove: () => setFilter({ ...filter, by: '' }) }] : []),
    ...(filter.cancelled ? [] : [{ label: t('Without cancelled'), remove: () => setFilter({ ...filter, cancelled: true }) }]),
  ];
  const yesterday = shiftDay(now, -1);
  const week = shiftDay(now, -6);
  const [month] = monthRange(0, now);
  const range = oneDay ? (from === now ? 'Today' : from === yesterday ? 'Yesterday' : 'Pick dates') : to === now && from === week ? '7 days' : to === now && from === month ? 'This month' : 'Pick dates';
  const [picking, setPicking] = useState(false);

  const pdf = t('Print or save PDF');
  const arrow = (label: string, by: number, Icon: LucideIcon, off = false) => <button type="button" className="btn btn-icon bg-surface text-ink shadow-card" aria-label={t(label)} title={t(label)} disabled={off} onClick={() => go(shiftDay(by < 0 ? from : to, by))}><Icon aria-hidden="true" className="flip" /></button>;

  const [text, setText] = useState('');
  const search = <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Name, truck, amount')} value={text} onText={setText} />;
  if (text.trim()) return <Page title={t('Day book')}>{search}<Found text={text} /></Page>;

  return <Page title={t('Day book')} actions={<>
    {can('Export') && <Link to={`/reports/business?from=${from}&to=${to}`} className="btn btn-icon head-icon" aria-label={pdf} title={pdf}><Printer aria-hidden="true" /></Link>}
        <Filters title="Filter day book" show={`${t('Show')} ${shown.length} ${t(plural(shown.length, 'entry', 'entries'))}`} onClear={() => { clear(); go(now); setPicking(false); }} component={({ open: show }) => <FilterButton count={active.length} onClick={show} />}>
          <Group label={t('Date')}><Chips label={t('Date')} options={(['Today', 'Yesterday', '7 days', 'This month', 'Pick dates'] as const).map((r) => [r, t(r)] as const)} value={picking ? 'Pick dates' : range}
            onChange={(r) => { setPicking(r === 'Pick dates'); if (r === 'Today') go(now); if (r === 'Yesterday') go(yesterday); if (r === '7 days') go(week, now); if (r === 'This month') go(month, now); }} /></Group>
          {(picking || range === 'Pick dates') && <div className="grid grid-cols-2 gap-3"><DateField label={t('From')} value={from} onText={(d) => d && go(d, d > to ? d : to)} /><DateField label={t('To')} value={to} onText={(d) => d && go(d < from ? d : from, d)} /></div>}
          {(new Set(all.map((e) => e.kind)).size > 1 || filter.kinds.length > 0) && <Group label={t('Type')}><Chips label={t('Type')} options={kinds.filter(([k]) => filter.kinds.includes(k) || all.some((e) => e.kind === k)).map(([k, label]) => [k, t(label)] as const)} value={filter.kinds as string[]} onChange={(k) => flipKind(k as EntryKind)} /></Group>}
          {people.length > 1 && <Select label={t('Person')} value={filter.person} options={[{ value: '', label: t('Any person') }, ...people.map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => setFilter({ ...filter, person: event.target.value })} />}
          {warehouses.length > 1 && <Select label={t('Warehouse')} value={filter.warehouse} options={[{ value: '', label: t('Any warehouse') }, ...warehouses.map((w) => ({ value: w.id, label: w.name }))]} onChange={(event) => setFilter({ ...filter, warehouse: event.target.value })} />}
          {adders.length > 1 && <Group label={t('Added by')}><Chips label={t('Added by')} options={[['', t('Everyone')] as const, ...adders.map((name) => [name, name] as const)]} value={filter.by} onChange={(by) => setFilter({ ...filter, by })} /></Group>}
          {(all.some((e) => e.status === 'Cancelled') || !filter.cancelled) && <Group label={t('Status')}><Chips label={t('Status')} options={[['yes', t('With cancelled')], ['no', t('Without cancelled')]] as const} value={filter.cancelled ? 'yes' : 'no'} onChange={(v) => setFilter({ ...filter, cancelled: v === 'yes' })} /></Group>}
        </Filters>
  </>}>
    {search}
    <div className="flex items-center justify-between gap-3">
      {arrow('Previous day', -1, ChevronLeft)}
      <h2 className="h5 text-center" aria-current="date">{rangeTitle(from, to)}</h2>
      {arrow('Next day', 1, ChevronRight, to >= now)}
    </div>
    {money && <CashBanner loading={days.loading} opening={closing - came + went} closing={closing} came={came} went={went} />}
    {(paidBy.size > 1 || method !== 'All') && <Chips label={t('Paid by')} options={[['All', t('All')] as const, ...methods.map((m) => [m, t(m)] as const)]} value={method} onChange={setMethod} />}
    <ActiveFilters filters={active} onClear={clear} />
    <QueryState query={query} shape="rows">{() => shown.length ? <Panel className="py-1.5!"><EntryRows entries={shown} dates={!oneDay} /></Panel> : all.length ? <Empty icon={FileText} title={t('No entry matches')} text={t('Try fewer filters.')}><button type="button" className="btn btn-outline" onClick={clear}>{t('Clear filters')}</button></Empty>
      : <Empty icon={FileText} title={t('No entries')} text={t('Nothing was added on this day.')} />}</QueryState>
  </Page>;
}

/** What the search box found in the entries of all days, newest first. */
function Found({ text }: { text: string }) {
  const { t } = useLanguage();
  const { people, mine } = useWorkspace();
  const [shown, setShown] = useState(50);
  const query = useEntries({ order: 'day', descending: true });
  return <QueryState query={query} shape="rows">{(all) => {
    const found = matchEntries(all.filter(mine), text, people);
    return found.length ? <Panel className="py-1.5!"><EntryRows entries={found.slice(0, shown)} dates />
      {found.length > shown && <button type="button" className="btn btn-ghost my-1.5 w-full" onClick={() => setShown(shown + 100)}>{t('Show more')}</button>}
    </Panel> : <Empty icon={Search} title={t('Nothing found')} text={t('Try a name, a truck number or an amount.')} />;
  }}</QueryState>;
}

/** The cash before and after, and what moved it. */
function CashBanner({ opening, closing, came, went, loading }: { opening: number; closing: number; came: number; went: number; loading: boolean }) {
  const { t } = useLanguage();
  const show = (value: string) => <span className={`amount block text-start font-extrabold ${loading ? 'opacity-60' : ''}`}>{loading ? '…' : value}</span>;
  return <section className="banner grid grid-cols-2 gap-x-3 gap-y-3.5">
    <p className="text-sm">{t('Opening cash')}<b className="text-2xl">{show(rsMinus(opening))}</b></p>
    <p className="text-end text-sm">{t('Closing cash')}<b className="text-2xl *:text-end!">{show(rsMinus(closing))}</b></p>
    {([['Money in', came], ['Money out', went]] as const).map(([label, amount]) => <p key={label} className="rounded-control border border-on-accent/35 px-3.5 py-2 text-[0.8125rem]">{t(label)}<b className="text-lg">{show(rs(amount))}</b></p>)}
  </section>;
}
