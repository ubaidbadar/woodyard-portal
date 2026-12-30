import { useState } from 'react';
import { Plus, Share2, Truck as TruckIcon } from 'lucide-react';
import { fold, namesMatch } from '../../data/names';
import type { Truck } from '../../data/model';
import { isFinished, isOff, truckTo } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal } from '../../ui';
import DayList, { ofSeveralMonths } from '../shared/day_list';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';
import { Empty, Panel } from '../shared/parts';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { useWorkspace } from '../workspace/workspace';
import ShareTruckList from './share_trucks';
import TruckRow from './truck_row';
import TruckTotals from './truck_totals';

/** Which orders the list shows, and what it says when there are none. */
const kinds = {
  All: null,
  Open: ['No open orders', 'Every order of these days is completed.'],
  Completed: ['Nothing completed yet', 'Open a truck and tap Complete order when the buyer has paid.'],
  Cancelled: ['Nothing cancelled', 'A truck you cancel stays here.'],
} as const;
type Orders = keyof typeof kinds;

/** The trucks of the chosen days, newest first: who they went to, what is received of the bill and what is left. */
export default function TruckList() {
  const { t } = useLanguage();
  const { can, byId } = useWorkspace();
  const [orders, setOrders] = useState<Orders>('All');
  const query = usePaidTrucks();
  const paidOf = (x: Truck) => query.data?.paid.get(x.id) ?? 0;
  const has = (x: Truck, words: string) => fold(truckTo(x, byId)).includes(words) || fold(x.number).includes(words) || fold(x.driver).includes(words) || x.drops.some((d) => { const p = byId.get(d.buyerId); return p && namesMatch(p.names, words); });
  const isIn = (x: Truck) => orders === 'All' || (orders === 'Cancelled' ? isOff(x) : !isOff(x) && isFinished(x, paidOf(x)) === (orders === 'Completed'));
  const all = [...(query.data?.trucks ?? [])].sort((a, b) => b.day.localeCompare(a.day));
  return <DayList title="Trucks" query={query} shape="trucks" all={all} one="truck" many="trucks" hint="Buyer or truck number" has={has}
    actions={(during, days) => {
      const list = during.filter(isIn);
      return <>
        {can('Export') && list.some((x) => !isOff(x)) && <Modal title={t('Share trucks')} component={({ open }) => <IconButton icon={Share2} label={t('Share trucks')} onClick={open} />}><ShareTruckList list={list} days={days} paid={query.data!.paid} only={orders === 'All' ? '' : orders} /></Modal>}
        {can('SendTrucks') && <IconButton icon={Plus} to="/send-truck" label={t('Send truck')} />}
      </>;
    }}
    icon={TruckIcon} none={['No trucks yet', 'Every truck you send shows here.']} noneNow="No trucks on these days">{(found, words, list) => {
      const shown = words ? found : found.filter(isIn);
      const month = Boolean(words) || ofSeveralMonths(shown);
      const [title, text] = kinds[orders] ?? ['', ''];
      const rows = <Panel rows>{shown.length ? <LongList key={list + orders} items={shown} first={50}>{(x) => <TruckRow key={x.id} truck={x} paid={paidOf(x)} month={month} />}</LongList>
        : <Empty icon={TruckIcon} title={t(title)} text={t(text)} />}</Panel>;
      if (words) return rows;
      return <>
        <TruckTotals trucks={found.filter((x) => !isOff(x))} paid={query.data!.paid} />
        <Chips line label={t('Orders')} options={(Object.keys(kinds) as Orders[]).map((kind) => [kind, t(kind)] as const)} value={orders} onChange={setOrders} />
        {rows}
      </>;
    }}</DayList>;
}
