import { useState } from 'react';
import { Package, Plus, Share2 } from 'lucide-react';
import { namesMatch, fold } from '../../data/names';
import type { Entry } from '../../data/model';
import { pickupsOf, whoseIs, type Whose } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import DayList, { ofSeveralMonths } from '../shared/day_list';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';
import { Empty, Panel } from '../shared/parts';
import TabsCard from '../shared/tabs_card';
import { Modal } from '../../ui';
import { isCollector, useEntries, usePeople, useWorkspace } from '../workspace/workspace';
import { ShareStockList } from './share_stock';
import StockRow from './stock_row';
import StockTotals from './stock_totals';

/** The stock of the chosen days, newest first, with all it cost. */
export default function StockList() {
  const { t } = useLanguage();
  const { mine, can, byId } = useWorkspace();
  const [chosen, setChosen] = useState<Whose>('All');
  const partners = usePeople(isCollector).length > 0;
  /** Someone collects with you, or did: then it matters whose each one is. */
  const seesOwners = (found: Entry[]) => can('SeeProfit') && (partners || found.some((e) => whoseIs(e) !== 'Mine'));
  const query = useEntries({ where: [['kind', '==', 'StockIn']] });
  const has = (e: Entry, words: string) => [...e.pickups.map((p) => p.workshopId), ...e.labourerIds].some((id) => { const p = byId.get(id); return p && namesMatch(p.names, words); }) || e.pickups.some((p) => fold(p.seller ?? '').includes(words));
  const all = (query.data ?? []).filter((e) => e.status !== 'Cancelled' && mine(e)).sort((a, b) => b.day.localeCompare(a.day));
  return <DayList title="Stock" query={query} shape="stocks" all={all} one="stock" many="stocks" hint="Workshop or labourer" has={has}
    actions={(during, days) => {
      const whose = seesOwners(during) ? chosen : 'All';
      const list = during.filter((e) => pickupsOf(e, whose).length);
      return <>
        {can('Export') && list.length > 0 && <Modal title={t('Share stock')} component={({ open }) => <IconButton icon={Share2} label={t('Share stock')} onClick={open} />}><ShareStockList list={list} days={days} whose={whose} /></Modal>}
        {can('AddStockIn') && <IconButton icon={Plus} to="/stock-in" label={t('Stock in')} />}
      </>;
    }}
    icon={Package} none={['No stock yet', 'Every stock in you save shows here.']} noneNow="No stock on these days">{(found, words, list) => {
      const owners = seesOwners(found);
      const whose = owners && !words ? chosen : 'All';
      const shown = found.filter((e) => pickupsOf(e, whose).length);
      const month = Boolean(words) || ofSeveralMonths(shown);
      const rows = shown.length ? <LongList key={list + whose} items={shown} first={50}>{(e) => <StockRow key={e.id} entry={e} owners={owners} whose={whose} month={month} />}</LongList>
        : <Empty icon={Package} title={t('Nothing here')} text={t('Tap the date at the top to choose other days.')} />;
      return <>
        {!words && <StockTotals entries={found} owners={owners} />}
        {owners && !words ? <TabsCard label={t('Whose')} options={[['All', t('All')], ['Mine', t('Only mine')], ['Shared', t('Partnership')]]} value={chosen} onChange={setChosen}>{rows}</TabsCard> : <Panel rows>{rows}</Panel>}
      </>;
    }}</DayList>;
}
