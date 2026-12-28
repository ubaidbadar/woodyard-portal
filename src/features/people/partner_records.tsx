import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowDownToLine, ChevronRight, Factory, Truck } from 'lucide-react';
import { dayMonth, munn, plural, rs } from '../../data/format';
import { sourceName, type Person } from '../../data/model';
import { toLedger } from '../../data/read';
import type { PartnerRow } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { EndFigure, Empty, Metric, QueryState, RowText } from '../shared/parts';
import LongList from '../shared/long_list';
import PickPeople from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import { HIDDEN, isWorkshop, usePeople, useRecords, useWorkspace } from '../workspace/workspace';
import { Details, isStock, isTruck, Lines } from './person_records';
import usePartnerRows from './usePartnerRows';

/** What he can be paid now; below nothing when he was paid more than that. */
const readyNow = (p: Person) => p.balance - p.waiting;
export const readyFor = (p: Person) => Math.max(0, readyNow(p));

export function PartnerCards({ p }: { p: Person }) {
  const { t } = useLanguage();
  const ready = readyNow(p);
  return <div className="grid grid-cols-2 gap-2.5">
    <Metric label={t(ready < 0 ? 'Paid extra' : 'Ready to pay')} value={rs(ready)} tone={ready > 0 ? 'bad' : undefined} note={t(ready < 0 ? 'cut from his next share' : 'you can pay it now')} />
    <Metric label={t('Waiting for buyer')} value={rs(p.waiting)} note={t('not paid yet')} />
  </div>;
}

type Tab = 'Shares' | 'Payments' | 'Details';
export function PartnerRecords({ p, seen }: { p: Person; seen: boolean }) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<Tab>('Shares');
  return <>
    {p.partnerRole === 'Collect' && <SharedWorkshops p={p} />}
    <TabsCard label={t('Partner')} options={(['Shares', 'Payments', 'Details'] as const).map((one) => [one, t(one)] as const)} value={tab} onChange={setTab}>
      {tab === 'Shares' ? <Shares p={p} seen={seen} /> : tab === 'Payments' ? <Payments p={p} seen={seen} /> : <Details p={p} />}
    </TabsCard>
  </>;
}

/** The workshops whose profit he shares, all ticked in one list. */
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

function Shares({ p, seen }: { p: Person; seen: boolean }) {
  const { t } = useLanguage();
  return <QueryState query={usePartnerRows(p)} shape="lines">{(rows) => rows.length ? <LongList items={rows} first={25}>{(row) => <ShareRow key={row.id + row.share.role + row.share.percent} row={row} seen={seen} />}</LongList>
    : <Empty icon={Truck} title={t('No shares yet')} text={t('His share of every truck and stock in shows here.')} />}</QueryState>;
}

function ShareRow({ row: { id, day, truck, share, ready, due }, seen }: { row: PartnerRow; seen: boolean }) {
  const { t } = useLanguage();
  const { byId } = useWorkspace();
  const from = truck && !share.pickups.length ? truck.drops.map((d) => byId.get(d.buyerId)?.name ?? t('Buyer')) : share.pickups.map((x) => t(sourceName(x, byId)));
  const [first = '', ...others] = [...new Set(from)];
  const waits = share.amount - ready;
  const state = share.amount === 0 ? t('No profit') : due > 0 ? `${rs(due)} ${t('ready')}` : waits > 0 ? `${rs(waits)} ${t('waiting')}` : t('Paid');
  const Icon = truck ? Truck : ArrowDownToLine;
  return <Link to={truck ? `/trucks/${id}` : `/stock-ins/${id}`} className="row">
    <span className="icon-tile"><Icon aria-hidden="true" /></span>
    <RowText title={`${munn(share.kg)} ${t('munn')}`} detail={<bdi>{t(dayMonth(day))} · {!truck && `${t('Stock in')}, `}{first}{others.length > 0 && ` +${others.length}`}</bdi>} />
    <EndFigure value={seen ? rs(share.amount) : HIDDEN} note={seen && state} tone={share.amount > 0 ? 'good' : undefined} />
  </Link>;
}

function Payments({ p, seen }: { p: Person; seen: boolean }) {
  const query = useRecords(`people/${p.id}/lines`, (d) => d, { order: 'createdAt', descending: true, count: 300 });
  return <QueryState query={{ ...query, data: query.data && toLedger(p, query.data) }} shape="lines">{(lines) => <Lines p={p} seen={seen} lines={lines.filter((l) => !isTruck(l) && !isStock(l))} />}</QueryState>;
}
