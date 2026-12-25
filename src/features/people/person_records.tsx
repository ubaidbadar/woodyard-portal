import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowDownToLine, Banknote, Camera, FileText, Truck, type LucideIcon } from 'lucide-react';
import { dayMonth, munn, rs, rsMinus, signedRs, today } from '../../data/format';
import { sum, type LedgerLine, type Person } from '../../data/model';
import { toLedger } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { Empty, QueryState, RowText } from '../shared/parts';
import Photo from '../shared/photo';
import TabsCard from '../shared/tabs_card';
import { HIDDEN, useEntries, useRecords, useWorkspace } from '../workspace/workspace';
import RateHistory from './rate_history';

type Tab = 'Ledger' | 'Second' | 'Photos' | 'Details';
const secondOf = (p: Person) => (p.type === 'Buyer' || p.type === 'TruckOwner' ? 'Trucks' : p.type === 'Workshop' ? 'Stock' : 'Jobs');
const isWages = (l: LedgerLine) => /^wages (earned|· stock in)/i.test(l.title);
const isStock = (l: LedgerLine) => l.title.startsWith('Stock in');
const isTruck = (l: LedgerLine) => l.title.startsWith('Truck');

/** Ledger | Stock, Trucks or Jobs | Photos | Details, on top of the lines they show. */
export default function Records({ p, seen }: { p: Person; seen: boolean }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('Ledger');
  const second = secondOf(p);
  const query = useRecords(`${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}/lines`, (d) => d, { order: 'createdAt', descending: true, count: 300 });
  const lines = query.data && toLedger(p, query.data);
  const belongs = { Trucks: isTruck, Stock: isStock, Jobs: isWages }[second];
  return <>
    <TabsCard label={t('Ledger')} options={[['Ledger', t('Ledger')], ['Second', t(second)], ['Photos', t('Photos')], ['Details', t('Details')]] as const} value={tab} onChange={setTab}>
      {tab === 'Details' ? <Details p={p} /> : tab === 'Photos' ? <Photos p={p} /> : <>
        {tab === 'Second' && p.type === 'Workshop' && <Bought p={p} />}
        <QueryState query={{ ...query, data: lines }} shape="lines">{(all) => <Lines key={tab} p={p} seen={seen} lines={tab === 'Ledger' ? all : all.filter(belongs)} />}</QueryState>
      </>}
    </TabsCard>
    {tab === 'Details' && <RateHistory p={p} />}
  </>;
}

function Lines({ p, lines, seen }: { p: Person; lines: LedgerLine[]; seen: boolean }) {
  const { t } = useLanguage();
  const [shown, setShown] = useState(25);
  if (!lines.length) return <Empty icon={FileText} title={t('Nothing here yet')} text={t('Entries show here.')} />;
  return <>
    {lines.slice(0, shown).map((l) => <Line key={l.id} l={l} p={p} seen={seen} />)}
    {lines.length > shown && <button type="button" className="btn btn-ghost my-1.5 w-full" onClick={() => setShown(shown + 50)}>{t('Show more')}</button>}
  </>;
}

/** What it was and when, and at the end how it moved the balance and what the balance was after it. */
function Line({ l, p, seen }: { l: LedgerLine; p: Person; seen: boolean }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  // Paid on the spot: the balance did not move, so it shows what was handed over.
  const onlyCash = l.paid > 0 && l.change === 0;
  const [Icon, tone]: [LucideIcon, string] = isStock(l) || isWages(l) ? [ArrowDownToLine, ''] : isTruck(l) ? [Truck, 'tone-buyer'] : [Banknote, l.title.startsWith('Advance given') ? 'tone-workshop' : l.change < 0 ? 'tone-bad' : ''];
  const words = l.measure === 'AdvanceLeft' ? (p.type === 'Workshop' && l.balanceAfter < 0 ? 'You owe' : 'Left') : l.measure === 'WagesDue' ? 'Due' : p.type === 'Workshop' ? (l.balanceAfter < 0 ? 'You owe' : 'Left') : 'Bal';
  const after = words === 'Left' || words === 'You owe' ? rs(l.balanceAfter) : rsMinus(l.balanceAfter);
  // A stock in opens in full, a payment on its page to be changed; anything else is opened from the day book.
  const opens = l.cancelled || l.entryId === '' ? '' : isStock(l) || isWages(l) ? `/stock-ins/${l.entryId}` : can('EditOld') && /^(Advance given|Payment taken|Payment given) ·/.test(l.title) ? `/money-out?change=${l.entryId}` : '';
  const parts = <>
    <span className={`icon-tile ${l.cancelled ? 'opacity-60' : tone}`}><Icon aria-hidden="true" /></span>
    <RowText title={<bdi className={l.cancelled ? 'text-muted line-through' : ''}>{t(l.title)}</bdi>} detail={<bdi>{[dayMonth(l.day), l.detail, l.paid > 0 && !onlyCash && seen && `${t('Paid')} ${rs(l.paid)}`, l.cancelled && t('Cancelled')].filter(Boolean).join(' · ')}</bdi>} />
    <span className="text-end">
      <span className={`amount block text-sm ${l.cancelled || onlyCash || !seen ? 'text-muted' : l.change >= 0 ? 'good' : 'bad'}`}>{!seen ? HIDDEN : onlyCash ? `${t('Paid')} ${rs(l.paid)}` : signedRs(l.change)}</span>
      {seen && !l.cancelled && <span className="sub text-xs">{t(words)} <span className="amount font-normal">{after}</span></span>}
    </span>
  </>;
  return opens ? <Link to={opens} className="row">{parts}</Link> : <div className="row" data-cancelled={l.cancelled || undefined}>{parts}</div>;
}

/** What was bought from a workshop, and its usual rate. */
function Bought({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const query = useEntries({ where: [['personIds', 'array-contains', p.id]] });
  const mine = query.data?.filter((e) => e.kind === 'StockIn' && e.status !== 'Cancelled').flatMap((e) => e.pickups.filter((x) => x.workshopId === p.id).map((x) => ({ day: e.day, kg: x.kg })));
  const month = today().slice(0, 7);
  const weight = (list?: { kg: number }[]) => (list ? `${munn(sum(list, (x) => x.kg))} ${t('munn')}` : '…');
  const figures = [['Bought', weight(mine)], ['This month', weight(mine?.filter((x) => x.day.startsWith(month)))], ['Usual rate', can('SeeRates') ? p.rate?.replace(' per munn', '') ?? t('Not set') : HIDDEN]] as const;
  return <dl className="grid grid-cols-3 gap-2 border-b border-line py-3">{figures.map(([label, value]) => <div key={label} className="min-w-0"><dt className="sub">{t(label)}</dt><dd className="amount text-start text-sm text-ink">{value}</dd></div>)}</dl>;
}

/** What is on the form, to read. */
function Details({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const facts = ([['Phone', p.phone || '—'], ['Second phone', p.phone2], [p.type === 'Workshop' ? 'Owner name' : "Father's name", p.fatherName], ['City', p.city], ['Address', p.area], ['CNIC', p.cnic], ['Usual rate', can('SeeRates') ? p.rate ?? '' : ''], ['Note', p.note]] as const).filter(([, value]) => value);
  return <dl className="space-y-2.5 py-3">{facts.map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-x-4 text-sm"><dt className="text-body">{t(label)}</dt><dd className="font-semibold text-ink"><bdi>{value}</bdi></dd></div>)}</dl>;
}

/** Their own pictures, then every one saved with their entries. */
function Photos({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const query = useEntries({ where: [['personIds', 'array-contains', p.id]] });
  return <QueryState query={query} shape="photos">{(entries) => {
    const ids = [p.photo, p.cnicPhoto, ...[...entries].sort((a, b) => b.day.localeCompare(a.day)).flatMap((e) => e.photos)].filter((id): id is string => Boolean(id));
    return ids.length ? <div className="grid grid-cols-3 gap-2 py-3">{ids.map((id) => <Photo key={id} base={base} id={id} alt={p.name} className="aspect-square w-full rounded-control" />)}</div> : <Empty icon={Camera} title={t('No photos')} text={t('Slips you add to entries show here.')} />;
  }}</QueryState>;
}
