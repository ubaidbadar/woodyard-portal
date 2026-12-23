import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Camera, ChevronLeft, ChevronRight, FileText, Printer, Share2 } from 'lucide-react';
import { dayMonth, isDay, minutes, plural, rs, rsMinus, shiftDay, today } from '../../data/format';
import { sum, type Entry, type EntryKind, type PayMethod } from '../../data/model';
import { toEntry } from '../../data/read';
import { dayBookText, monthRange, rangeTitle } from '../../data/reports';
import { ID } from '../../hooks/useCollection';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal, Select } from '../../ui';
import { DateField, Group } from '../shared/fields';
import Filters, { ActiveFilters, FilterButton } from '../shared/filters';
import Page from '../shared/page';
import { Empty, Metric, Panel, QueryState } from '../shared/parts';
import { Ticks, WhatsAppText } from '../shared/share_parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { EntryTable } from './entry_parts';

const methods: PayMethod[] = ['Cash', 'Bank', 'JazzCash'];
const kinds = [['StockIn', 'Stock in'], ['Truck', 'Truck sold'], ['MoneyIn', 'Money in'], ['MoneyOut', 'Money out'], ['Wages', 'Wages'], ['Expense', 'Expense'], ['Advance', 'Advance'], ['Move', 'Move stock'], ['Correction', 'Correct stock']] as const satisfies readonly (readonly [EntryKind, string])[];
const noFilters = { kinds: [] as EntryKind[], person: '', warehouse: '', by: '', cancelled: true };
const dayPattern = (text: string | null, fallback: string) => (text && isDay(text) && text <= today() ? text : fallback);

/** Every entry of a day, or of several days, with the cash before and after. The days are in the address. */
export default function DayBook() {
  const { t } = useLanguage();
  const navigate = useNavigate();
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
  const [withMoney, setWithMoney] = useState(false);
  const query = useRecords('entries', toEntry, { where: [['day', '>=', from], ['day', '<=', to]] });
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
  const flip = (kind: EntryKind) => setFilter({ ...filter, kinds: filter.kinds.includes(kind) ? filter.kinds.filter((k) => k !== kind) : [...filter.kinds, kind] });
  const clear = () => { setFilter(noFilters); setMethod('All'); };
  const active = [
    ...filter.kinds.map((kind) => ({ label: t(kinds.find(([k]) => k === kind)![1]), remove: () => flip(kind) })),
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

  return <Modal title={t('Share day book')} component={({ open }) => <Page title={t('Day book')} subtitle={rangeTitle(from, to)} menu={[
    { label: t('Share day book'), icon: Share2, onClick: open },
    can('Export') && { label: t('Print or save PDF'), icon: Printer, onClick: () => void navigate(`/reports/business?from=${from}&to=${to}`) },
    { label: t('Slips and photos'), icon: Camera, onClick: () => void navigate('/slips') },
  ]}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 max-tab:w-full">
        <button type="button" className="chip max-tab:flex-1 max-tab:justify-center" aria-label={t('Previous day')} onClick={() => go(shiftDay(from, -1))}><ChevronLeft aria-hidden="true" className="flip" /><bdi>{dayMonth(shiftDay(from, -1))}</bdi></button>
        <span className="chip cursor-default max-tab:flex-1 max-tab:justify-center" aria-current="date" data-on><bdi>{oneDay ? dayMonth(from) : `${dayMonth(from)} – ${dayMonth(to)}`}</bdi></span>
        <button type="button" className="chip max-tab:flex-1 max-tab:justify-center" aria-label={t('Next day')} disabled={to >= now} onClick={() => go(shiftDay(to, 1))}><bdi>{dayMonth(shiftDay(to, 1))}</bdi><ChevronRight aria-hidden="true" className="flip" /></button>
      </div>
      <div className="flex items-start gap-2 max-tab:ms-auto">
        {(paidBy.size > 1 || method !== 'All') && <Chips label={t('Paid by')} options={[['All', t('All')] as const, ...methods.map((m) => [m, t(m)] as const)]} value={method} onChange={setMethod} />}
        <Filters title="Filter day book" show={`${t('Show')} ${shown.length} ${t(plural(shown.length, 'entry', 'entries'))}`} onClear={() => { clear(); go(now); setPicking(false); }} component={({ open: show }) => <FilterButton count={active.length} onClick={show} />}>
          <Group label={t('Date')}><Chips label={t('Date')} options={(['Today', 'Yesterday', '7 days', 'This month', 'Pick dates'] as const).map((r) => [r, t(r)] as const)} value={picking ? 'Pick dates' : range}
            onChange={(r) => { setPicking(r === 'Pick dates'); if (r === 'Today') go(now); if (r === 'Yesterday') go(yesterday); if (r === '7 days') go(week, now); if (r === 'This month') go(month, now); }} /></Group>
          {(picking || range === 'Pick dates') && <div className="grid grid-cols-2 gap-3"><DateField label={t('From')} value={from} onText={(d) => d && go(d, d > to ? d : to)} /><DateField label={t('To')} value={to} onText={(d) => d && go(d < from ? d : from, d)} /></div>}
          {(new Set(all.map((e) => e.kind)).size > 1 || filter.kinds.length > 0) && <Group label={t('Type')}><Chips label={t('Type')} options={kinds.filter(([k]) => filter.kinds.includes(k) || all.some((e) => e.kind === k)).map(([k, label]) => [k, t(label)] as const)} value={filter.kinds as string[]} onChange={(k) => flip(k as EntryKind)} /></Group>}
          {people.length > 1 && <Select label={t('Person')} value={filter.person} options={[{ value: '', label: t('Any person') }, ...people.map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => setFilter({ ...filter, person: event.target.value })} />}
          {warehouses.length > 1 && <Select label={t('Warehouse')} value={filter.warehouse} options={[{ value: '', label: t('Any warehouse') }, ...warehouses.map((w) => ({ value: w.id, label: w.name }))]} onChange={(event) => setFilter({ ...filter, warehouse: event.target.value })} />}
          {adders.length > 1 && <Group label={t('Added by')}><Chips label={t('Added by')} options={[['', t('Everyone')] as const, ...adders.map((name) => [name, name] as const)]} value={filter.by} onChange={(by) => setFilter({ ...filter, by })} /></Group>}
          {(all.some((e) => e.status === 'Cancelled') || !filter.cancelled) && <Group label={t('Status')}><Chips label={t('Status')} options={[['yes', t('With cancelled')], ['no', t('Without cancelled')]] as const} value={filter.cancelled ? 'yes' : 'no'} onChange={(v) => setFilter({ ...filter, cancelled: v === 'yes' })} /></Group>}
        </Filters>
      </div>
    </div>
    <ActiveFilters filters={active} onClear={clear} />
    {money && <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
      <Metric label={t('Opening cash')} value={rsMinus(closing - came + went)} loading={days.loading} />
      <Metric label={t('Money in')} value={rs(came)} tone="good" loading={days.loading} />
      <Metric label={t('Money out')} value={rs(went)} tone="bad" loading={days.loading} />
      <Metric label={t('Closing cash')} value={rsMinus(closing)} loading={days.loading} />
    </div>}
    <QueryState query={query} shape="table">{() => <Panel>{shown.length ? <EntryTable entries={shown} full dates={!oneDay} /> : all.length ? <Empty icon={FileText} title={t('No entry matches')} text={t('Try fewer filters.')}><button type="button" className="btn btn-outline" onClick={clear}>{t('Clear filters')}</button></Empty>
      : <Empty icon={FileText} title={t('No entries')} text={t('Nothing was added on this day.')} />}</Panel>}</QueryState>
  </Page>}>
    <div className="space-y-5">
      <Ticks always={['Stock']} ticks={money ? [{ key: 'money', label: 'Money', hint: 'Amount paid or received on each entry', on: withMoney }] : []} onToggle={() => setWithMoney(!withMoney)} />
      <WhatsAppText text={dayBookText(from, all, withMoney && money, to)} />
    </div>
  </Modal>;
}
