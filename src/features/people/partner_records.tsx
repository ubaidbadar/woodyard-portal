import { useState } from 'react';
import { Link } from 'react-router';
import { ChevronRight, Factory, Truck } from 'lucide-react';
import { dayMonth, munn, plural, rs } from '../../data/format';
import { sourceName, type Person } from '../../data/model';
import { toLedger } from '../../data/read';
import { partnerTrucks, type PartnerTruck } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { EndFigure, Empty, Metric, QueryState, RowText } from '../shared/parts';
import LongList from '../shared/long_list';
import PickPeople from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { HIDDEN, isWorkshop, usePeople, useRecords, useWorkspace } from '../workspace/workspace';
import { Details, isTruck, Lines } from './person_records';

/** What he can be paid now; below nothing when he was paid more than that. */
const readyNow = (p: Person) => p.balance - p.waiting;
export const readyFor = (p: Person) => Math.max(0, readyNow(p));

export function PartnerCards({ p }: { p: Person }) {
  const { t } = useLanguage();
  const ready = readyNow(p);
  return <div className="grid grid-cols-2 gap-3">
    <Metric label={t(ready < 0 ? 'Paid extra' : 'Ready to pay')} value={rs(ready)} tone={ready > 0 ? 'bad' : undefined} note={t(ready < 0 ? 'cut from his next share' : 'the buyer has paid')} />
    <Metric label={t('Waiting for buyer')} value={rs(p.waiting)} note={t('not paid yet')} />
  </div>;
}

type Tab = 'Trucks' | 'Payments' | 'Details';
export function PartnerRecords({ p, seen }: { p: Person; seen: boolean }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('Trucks');
  return <>
    {p.partnerRole === 'Collect' && <SharedWorkshops p={p} />}
    <TabsCard label={t('Partner')} options={(['Trucks', 'Payments', 'Details'] as const).map((one) => [one, t(one)] as const)} value={tab} onChange={setTab}>
      {tab === 'Trucks' ? <Trucks p={p} seen={seen} /> : tab === 'Payments' ? <Payments p={p} seen={seen} /> : <Details p={p} />}
    </TabsCard>
  </>;
}

/** The workshops whose profit he gets half of, all ticked in one list. */
function SharedWorkshops({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { repo, can, byId } = useWorkspace();
  const all = usePeople(isWorkshop);
  const saved = all.filter((w) => w.partnerId === p.id).map((w) => w.id);
  const [ticked, setTicked] = useState<string[]>();
  const chosen = ticked ?? saved;
  if (!can('EditPeople')) return null;
  return <PickPeople several title={t('Workshops you share')} people={all} chosen={chosen} detail={(w) => [w.city, w.partnerId && w.partnerId !== p.id && byId.get(w.partnerId)?.name].filter(Boolean).join(' · ')}
    onChange={(ids) => { setTicked(ids); void repo.shareWorkshops(p.id, ids); }}
    component={({ open }) => <button type="button" className="flex w-full cursor-pointer items-center gap-3 rounded-card bg-surface p-3.5 text-start shadow-card" onClick={open}>
      <span className="icon-tile"><Factory aria-hidden="true" /></span>
      <RowText title={t('Workshops you share')} detail={chosen.length ? `${chosen.length} ${t(plural(chosen.length, 'workshop'))}` : t('Tap to choose them')} />
      <ChevronRight aria-hidden="true" className="flip shrink-0 text-muted" />
    </button>} />;
}

function Trucks({ p, seen }: { p: Person; seen: boolean }) {
  const { t } = useLanguage();
  const query = usePaidTrucks();
  return <QueryState query={query} shape="lines">{({ trucks, paid }) => {
    const rows = partnerTrucks(p, trucks, paid);
    if (!rows.length) return <Empty icon={Truck} title={t('No trucks yet')} text={t('His share of every truck shows here.')} />;
    return <LongList items={rows} first={25}>{(row) => <TruckRow key={row.truck.id + row.share.role} row={row} partnerId={p.id} seen={seen} />}</LongList>;
  }}</QueryState>;
}

function TruckRow({ row: { truck, share, ready, due }, partnerId, seen }: { row: PartnerTruck; partnerId: string; seen: boolean }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const from = share.role === 'Collect' ? truck.pickups.filter((x) => x.partnerId === partnerId).map((x) => t(sourceName(x, byId))) : truck.drops.map((d) => byId.get(d.buyerId)?.name ?? t('Buyer'));
  const [first = '', ...others] = [...new Set(from)];
  const waits = share.amount - ready;
  const state = share.amount === 0 ? t('No profit') : due > 0 ? `${rs(due)} ${t('ready')}` : waits > 0 ? `${rs(waits)} ${t('waiting')}` : t('Paid');
  return <Link to={`/trucks/${truck.id}`} className="row">
    <span className="icon-tile"><Truck aria-hidden="true" /></span>
    <RowText title={`${munn(share.kg)} ${t('munn')}`} detail={<bdi>{dayMonth(truck.day)} · {first}{others.length > 0 && ` +${others.length}`}</bdi>} />
    <EndFigure value={seen ? rs(share.amount) : HIDDEN} note={seen && state} tone={share.amount > 0 ? 'good' : undefined} />
  </Link>;
}

function Payments({ p, seen }: { p: Person; seen: boolean }) {
  const query = useRecords(`people/${p.id}/lines`, (d) => d, { order: 'createdAt', descending: true, count: 300 });
  return <QueryState query={{ ...query, data: query.data && toLedger(p, query.data) }} shape="lines">{(lines) => <Lines p={p} seen={seen} lines={lines.filter((l) => !isTruck(l))} />}</QueryState>;
}
