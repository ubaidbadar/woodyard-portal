import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus, SearchX, Truck as TruckIcon } from 'lucide-react';
import { between, inDays, monthOf, type Days } from '../../data/days';
import { isDay, today } from '../../data/format';
import { fold, namesMatch } from '../../data/names';
import type { Truck } from '../../data/model';
import { isFinished, truckTo } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { DaysText } from '../shared/days_sheet';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';
import Page from '../shared/page';
import { Empty, Panel, QueryState } from '../shared/parts';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { useWorkspace } from '../workspace/workspace';
import TruckRow from './truck_row';
import TruckTotals from './truck_totals';

const kinds = ['All', 'Open', 'Completed', 'Cancelled'] as const;
type Orders = (typeof kinds)[number];

/** The trucks of the chosen days, newest first: who they went to, what is received of the bill and what is left. The days are in the address, so coming back keeps them. */
export default function TruckList() {
  const { t } = useLanguage();
  const { can, byId } = useWorkspace();
  const [text, setText] = useState('');
  const [orders, setOrders] = useState<Orders>('All');
  const [params, setParams] = useSearchParams();
  const query = usePaidTrucks();
  const words = fold(text);
  const paid = query.data?.paid ?? new Map<string, number>();
  const about = (x: Truck) => fold(truckTo(x, byId)).includes(words) || fold(x.number).includes(words) || fold(x.driver).includes(words) || x.drops.some((d) => { const p = byId.get(d.buyerId); return p && namesMatch(p.names, words); });
  const all = [...(query.data?.trucks ?? [])].sort((a, b) => b.day.localeCompare(a.day));
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? ''];
  // Until some are chosen: this month, or the newest that has any, so the page is not empty on the first of a month.
  const days = isDay(from) && isDay(to) ? between(from, to) : monthOf(all[0]?.day ?? today(), today());
  const during = (chosen: Days) => all.filter((x) => inDays(x.day, chosen));
  const show = (chosen: Days) => { const count = during(chosen).length; return count ? `${t('Show')} ${count} ${t(count === 1 ? 'truck' : 'trucks')}` : t('Show'); };
  return <Page title={t('Trucks')} search={{ text, onText: setText, placeholder: t('Buyer or truck number') }} actions={<>
    {can('SendTrucks') && <IconButton icon={Plus} to="/send-truck" label={t('Send truck')} />}
  </>} before={all.length > 0 && <DaysText all days={days} onPick={(next) => setParams({ from: next.from, to: next.to }, { replace: true })} marked={new Set(all.map((x) => x.day))} button={show} />}>
    <QueryState query={query} shape="rows">{() => {
      if (!all.length) return <Empty icon={TruckIcon} title={t('No trucks yet')} text={t('Every truck you send shows here.')} />;
      const found = words ? all.filter(about) : during(days);
      if (!found.length) return words ? <Empty icon={SearchX} title={t('Nothing found')} text={t('Try another name.')} />
        : <Empty icon={TruckIcon} title={t('No trucks on these days')} text={t('Tap the date at the top to choose other days.')} />;
      const isIn = (x: Truck) => orders === 'All' || (orders === 'Cancelled' ? x.cancelled : !x.cancelled && isFinished(x, paid.get(x.id) ?? 0) === (orders === 'Completed'));
      const shown = words ? found : found.filter(isIn);
      const month = Boolean(words) || new Set(shown.map((x) => x.day.slice(0, 7))).size > 1;
      const rows = shown.length ? <LongList key={(words || days.from + days.to) + orders} items={shown} first={50}>{(x) => <TruckRow key={x.id} truck={x} paid={paid.get(x.id) ?? 0} month={month} />}</LongList>
        : orders === 'Cancelled' ? <Empty icon={TruckIcon} title={t('Nothing cancelled')} text={t('A truck you cancel stays here.')} /> : orders === 'Open' ? <Empty icon={TruckIcon} title={t('No open orders')} text={t('Every order of these days is completed.')} />
          : <Empty icon={TruckIcon} title={t('Nothing completed yet')} text={t('Open a truck and tap Complete order when the buyer has paid.')} />;
      if (words) return <Panel className="py-1.5!">{rows}</Panel>;
      return <>
        <TruckTotals trucks={found.filter((x) => !x.cancelled)} paid={paid} />
        <Chips label={t('Orders')} options={kinds.map((kind) => [kind, t(kind)] as const)} value={orders} onChange={setOrders} />
        <Panel className="py-1.5!">{rows}</Panel>
      </>;
    }}</QueryState>
  </Page>;
}
