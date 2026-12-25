import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowDownToLine, Banknote, Bell, Camera, FileText, Pencil, Truck, Users } from 'lucide-react';
import { dayMonth, munn, rs, rsMinus, signedRs, today, waNumber } from '../../data/format';
import { advanceLeft, place, sum, typeLabel, wagesDue, type LedgerLine, type Person as PersonRecord } from '../../data/model';
import { toLedger } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { Card, Chips } from '../../ui';
import { AddReminder } from '../records/reminders';
import { EntryRows } from '../records/entry_parts';
import Page from '../shared/page';
import { Bar, Empty, Face, Metric, Panel, QueryState, RowText, signTone } from '../shared/parts';
import Photo from '../shared/photo';
import RateHistory from './rate_history';
import { HIDDEN, useEntries, useRecords, useWorkspace } from '../workspace/workspace';

/** "Buyer · Kasur · Haji Rafiq · 0321 5550199" */
export function personLine(p: PersonRecord, t: (text: string) => string) {
  return [p.type !== 'Workshop' && [p.type, ...p.extraTypes].map((k) => t(typeLabel[k])).join(', '), place(p), p.fatherName, p.phone].filter(Boolean).join(' · ');
}

/** One person or workshop, with the round picture, what they are and Edit at the top. */
export default function PersonPage({ workshops }: { workshops: boolean }) {
  const { t } = useLanguage();
  const { id } = useParams();
  const { everyone, can } = useWorkspace();
  const p = everyone.find((person) => person.id === id);
  const base = workshops ? '/workshops' : '/people';
  if (!p) return <Page title={t(workshops ? 'Workshops' : 'People')} back={base}><Empty icon={Users} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to={base} className="btn btn-outline">{t('Show all')}</Link></Empty></Page>;
  const edit = `${t('Edit')}: ${p.name}`;
  return <Page title={p.name} subtitle={personLine(p, t)} back={base} lead={<Face name={p.name} photo={p.photo} className="size-11 text-sm" />}
    actions={can('EditPeople') && <Link to={`${base}/${p.id}/edit`} className="btn btn-icon head-icon" aria-label={edit} title={t('Edit')}><Pencil aria-hidden="true" /></Link>}>
    <Person key={p.id} p={p} />
  </Page>;
}

function Person({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const digits = p.phone.replace(/\D/g, '');
  const mayMoney = can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance');
  const at = p.type === 'Workshop' ? 'workshops' : 'people';
  const docs = useRecords(`${at}/${p.id}/lines`, (d) => d, { order: 'createdAt', descending: true, count: 300 });
  const lines = docs.data ? toLedger(p, docs.data) : undefined;
  return <>
    {mayMoney && (p.type === 'Workshop' ? <AdvanceBanner p={p} /> : p.type === 'Labourer' ? <LabourCards p={p} /> : <Owes p={p} lines={lines} />)}
    <Actions p={p} />
    <div className="flex gap-2 *:flex-auto *:px-1 *:text-sm">
      {digits && <a className="btn btn-outline" href={`tel:${p.phone}`}>{t('Call')}</a>}
      {digits && p.whatsapp && <a className="btn btn-outline" href={`https://wa.me/${waNumber(p.phone)}`} target="_blank" rel="noreferrer">{t('WhatsApp')}</a>}
      {can('Export') && mayMoney && <Link className="btn btn-outline" to={`/${at}/${p.id}/statement`}>{t('Share PDF')}</Link>}
    </div>
    {p.type === 'Workshop' && <Purchases p={p} />}
    <Records p={p} lines={lines} loading={docs.loading} error={docs.error} hidden={!mayMoney} />
    {p.type === 'Workshop' && can('SeeRates') && <RateHistory p={p} />}
  </>;
}

function AdvanceBanner({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const left = advanceLeft(p);
  const used = p.advanceGiven > 0 ? p.advanceUsed / p.advanceGiven : 0;
  return <section className="banner">
    <p className="text-sm">{t(left >= 0 ? 'Advance left' : 'You owe')}</p>
    <p className="amount text-start text-4xl font-extrabold tracking-tight">{rs(left)}</p>
    <div className="mt-4"><Bar part={used} /></div>
    <div className="mt-2.5 flex justify-between gap-4 text-sm"><span>{t('Used')} <span className="amount font-semibold">{rs(p.advanceUsed)}{p.advanceGiven > 0 && ` · ${Math.round(used * 100)}%`}</span></span><span>{t('Given')} <span className="amount font-semibold">{rs(p.advanceGiven)}</span></span></div>
  </section>;
}

function LabourCards({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const due = Math.max(0, wagesDue(p));
  const card = (label: string, amount: number, tone: string, done: number, all: number, words: string) => <Card padding="none" className="min-w-0 px-4 py-3.5">
    <p className="text-[0.8125rem] text-muted">{t(label)}</p>
    <p className={`amount text-start text-xl font-extrabold ${amount ? tone : 'text-ink'}`}>{rs(amount)}</p>
    <div className="my-1.5"><Bar part={all ? done / all : 0} /></div>
    <p className="text-[0.8125rem] text-muted">{t(words)} <span className="amount font-normal">{rs(done)}</span> {t('of')} <span className="amount font-normal">{rs(all)}</span></p>
  </Card>;
  return <div className="grid grid-cols-2 gap-3">
    {card('Wages to pay him', due, 'bad', p.wagesSettled, p.wagesEarned, 'Paid')}
    {card('Advance left', Math.max(0, advanceLeft(p)), 'good', p.advanceUsed, p.advanceGiven, 'Cut')}
  </div>;
}

function Owes({ p, lines }: { p: PersonRecord; lines?: LedgerLine[] }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const theyOwe = p.type === 'Buyer' ? p.balance >= 0 : p.balance < 0;
  const last = lines?.find((l) => !l.cancelled && l.title.startsWith('Payment'));
  return <Card className="flex flex-wrap items-center gap-4">
    <div className="min-w-0 flex-1"><p className="text-sm text-muted">{t(p.balance === 0 ? 'Settled' : theyOwe ? 'They owe you' : 'You owe them')}</p>
      <p className={`amount text-start text-4xl font-extrabold tracking-tight whitespace-nowrap ${p.balance === 0 ? 'text-ink' : theyOwe ? 'good' : 'bad'}`}>{rs(p.balance)}</p>
      {last && <p className="text-sm text-muted">{t('Last payment')} <bdi>{dayMonth(last.day)}</bdi></p>}</div>
    <div className="flex w-full flex-wrap gap-2">
      {can('AddMoney') && <Link className="btn btn-primary flex-1" to={`/money-${p.type === 'Buyer' ? 'in' : 'out'}?person=${p.id}`}><Banknote aria-hidden="true" />{t(p.type === 'Buyer' ? 'Take payment' : 'Pay')}</Link>}
      <AddReminder personId={p.id} component={({ open }) => <button className="btn btn-outline flex-1" onClick={open}><Bell aria-hidden="true" />{t('Remind')}</button>} />
    </div>
  </Card>;
}

function Actions({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const money = can('AddMoney');
  const links = p.type === 'Workshop' ? [
    can('AddStockIn') && { to: `/stock-in?workshop=${p.id}`, label: 'Stock in', icon: ArrowDownToLine },
    money && { to: `/money-out?person=${p.id}&advance=1`, label: 'Give advance', icon: Banknote },
  ] : p.type === 'Labourer' ? [
    money && { to: `/money-out?person=${p.id}&advance=1`, label: 'Give advance', icon: Banknote },
    money && { to: `/wages/${p.id}`, label: 'Pay wages', icon: Users },
  ] : p.type === 'Buyer' ? [can('SendTrucks') && { to: `/send-truck?buyer=${p.id}`, label: 'Send truck', icon: Truck }] : [];
  const shown = links.filter((link) => link !== false);
  return shown.length === 0 ? null : <div className="flex gap-2.5">
    {shown.map((link) => <Link key={link.to} to={link.to} className={`btn flex-1 px-2 ${['Stock in', 'Pay wages'].includes(link.label) ? 'btn-primary' : 'btn-outline'}`}><link.icon aria-hidden="true" />{t(link.label)}</Link>)}
  </div>;
}

function Purchases({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const query = useEntries({ where: [['personIds', 'array-contains', p.id]] });
  const mine = (query.data ?? []).filter((e) => e.kind === 'StockIn' && e.status !== 'Cancelled').flatMap((e) => e.pickups.filter((x) => x.workshopId === p.id).map((x) => ({ day: e.day, kg: x.kg })));
  const month = today().slice(0, 7);
  return <div className="grid grid-cols-3 gap-3">
    <Metric label={t('Bought')} value={query.data ? munn(sum(mine, (x) => x.kg)) : '…'} note={t('munn')} />
    <Metric label={t('This month')} value={query.data ? munn(sum(mine.filter((x) => x.day.startsWith(month)), (x) => x.kg)) : '…'} note={t('munn')} />
    <Metric label={t('Usual rate')} value={can('SeeRates') ? p.rate?.replace(' per munn', '') ?? '—' : HIDDEN} note={t('per munn')} />
  </div>;
}

type Tab = 'Entries' | 'Trucks' | 'Jobs' | 'Photos' | 'Details';

function Records({ p, lines, loading, error, hidden }: { p: PersonRecord; lines?: LedgerLine[]; loading: boolean; error?: string; hidden: boolean }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('Entries');
  const [shown, setShown] = useState(25);
  const tabs: Tab[] = ['Entries', ...(p.type === 'Buyer' ? ['Trucks' as const] : p.type === 'Labourer' ? ['Jobs' as const] : []), 'Photos', 'Details'];
  return <Panel title={t('Ledger')} action={<Chips className="*:px-3" label={t('Ledger')} options={tabs.map((name) => [name, t(name)] as const)} value={tab} onChange={setTab} />}>
    {tab === 'Details' ? <Details p={p} /> : tab !== 'Entries' ? <Linked p={p} tab={tab} />
      : <QueryState query={{ data: lines, loading, error, refetch: () => window.location.reload() }}>{(list) => list.length === 0 ? <Empty icon={FileText} title={t('No entries')} /> : <>
        {list.slice(0, shown).map((l) => <div key={l.id} className="row" data-cancelled={l.cancelled || undefined}>
          <RowText title={<bdi className={l.cancelled ? 'text-muted line-through' : ''}>{t(l.title)}</bdi>} detail={<bdi>{[dayMonth(l.day), l.detail, l.paid > 0 && l.change !== 0 && !hidden && rs(l.paid)].filter(Boolean).join(' · ')}</bdi>} />
          <span className="text-end"><span className={`amount block text-sm ${l.cancelled ? 'text-muted' : signTone(l.change) ?? 'text-ink'}`}>{hidden ? HIDDEN : l.change !== 0 ? signedRs(l.change) : l.paid > 0 ? rs(l.paid) : ''}</span>
            {!hidden && <span className="sub text-xs">{t(p.type === 'Workshop' ? 'left' : 'Bal')} <span className="amount font-normal">{rsMinus(l.balanceAfter)}</span></span>}</span>
        </div>)}
        {list.length > shown && <button className="btn btn-ghost mt-2 w-full" onClick={() => setShown(shown + 50)}>{t('Show more')}</button>}
      </>}</QueryState>}
  </Panel>;
}

/** What is on the form, to read. */
function Details({ p }: { p: PersonRecord }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const facts = [['Phone', p.phone], ['Second phone', p.phone2], [p.type === 'Workshop' ? 'Owner name' : "Father's name", p.fatherName], ['City', p.city], ['Address', p.area], ['CNIC', p.cnic], ['Usual rate', can('SeeRates') ? p.rate ?? '' : ''], ['Note', p.note]].filter(([, value]) => value);
  return <dl className="space-y-2.5">{facts.map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-x-4 text-sm"><dt className="text-muted">{t(label!)}</dt><dd className="font-semibold text-ink"><bdi>{value}</bdi></dd></div>)}</dl>;
}

/** This buyer's trucks, a labourer's jobs, or every photo saved with their entries. */
function Linked({ p, tab }: { p: PersonRecord; tab: 'Trucks' | 'Jobs' | 'Photos' }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const query = useEntries({ where: [['personIds', 'array-contains', p.id]] });
  return <QueryState query={query}>{(all) => {
    const entries = [...all].sort((a, b) => b.day.localeCompare(a.day));
    if (tab !== 'Photos') {
      const list = entries.filter((e) => e.kind === (tab === 'Trucks' ? 'Truck' : 'StockIn'));
      return list.length ? <EntryRows entries={list} dates /> : <Empty icon={tab === 'Trucks' ? Truck : ArrowDownToLine} title={t(tab === 'Trucks' ? 'No trucks yet' : 'No jobs yet')} />;
    }
    const photos = [...(p.photo ? [p.photo] : []), ...(p.cnicPhoto ? [p.cnicPhoto] : []), ...entries.flatMap((e) => e.photos)];
    return photos.length ? <div className="grid grid-cols-3 gap-2">{photos.map((id) => <Photo key={id} base={base} id={id} alt={p.name} className="aspect-square w-full rounded-control" />)}</div> : <Empty icon={Camera} title={t('No photos')} text={t('Slips you add to entries show here.')} />;
  }}</QueryState>;
}
