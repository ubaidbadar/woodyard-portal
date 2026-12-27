import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Package, Plus, SearchX } from 'lucide-react';
import { between, inDays, monthOf, type Days } from '../../data/days';
import { isDay, today } from '../../data/format';
import { namesMatch, fold } from '../../data/names';
import type { Entry } from '../../data/model';
import { pickupsOf, whoseIs, type Whose } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { DaysText } from '../shared/days_sheet';
import Page from '../shared/page';
import { Empty, Panel, QueryState } from '../shared/parts';
import TabsCard from '../shared/tabs_card';
import { isCollector, useEntries, usePeople, useWorkspace } from '../workspace/workspace';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';
import StockRow from './stock_row';
import StockTotals from './stock_totals';

/** The stock of the chosen days, newest first, with all it cost. The days are in the address, so coming back keeps them. */
export default function StockList() {
  const { t } = useLanguage();
  const { mine, can, byId } = useWorkspace();
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<Whose>('All');
  const partners = usePeople(isCollector).length > 0;
  const [params, setParams] = useSearchParams();
  const query = useEntries({ where: [['kind', '==', 'StockIn']] });
  const words = fold(text);
  const about = (e: Entry) => [...e.pickups.map((p) => p.workshopId), ...e.labourerIds].some((id) => { const p = byId.get(id); return p && namesMatch(p.names, words); }) || e.pickups.some((p) => fold(p.seller ?? '').includes(words));
  const all = (query.data ?? []).filter((e) => e.status !== 'Cancelled' && mine(e)).sort((a, b) => b.day.localeCompare(a.day));
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? ''];
  // Until some are chosen: this month, or the newest that has any, so the page is not empty on the first of a month.
  const days = isDay(from) && isDay(to) ? between(from, to) : monthOf(all[0]?.day ?? today(), today());
  const during = (chosen: Days) => all.filter((e) => inDays(e.day, chosen));
  const show = (chosen: Days) => { const count = during(chosen).length; return count ? `${t('Show')} ${count} ${t(count === 1 ? 'stock' : 'stocks')}` : t('Show'); };
  return <Page title={t('Stock')} search={{ text, onText: setText, placeholder: t('Workshop or labourer') }} actions={<>
    {can('AddStockIn') && <IconButton icon={Plus} to="/stock-in" label={t('Stock in')} />}
  </>} before={all.length > 0 && <DaysText all days={days} onPick={(next) => setParams({ from: next.from, to: next.to }, { replace: true })} marked={new Set(all.map((e) => e.day))} button={show} />}>
    <QueryState query={query} shape="rows">{() => {
      const found = words ? all.filter(about) : during(days);
      if (!all.length) return <Empty icon={Package} title={t('No stock yet')} text={t('Every stock in you save shows here.')} />;
      // Someone collects with you, or did: then it matters whose each one is.
      const owners = can('SeeProfit') && (partners || found.some((e) => whoseIs(e) !== 'Mine'));
      const whose = owners && !words ? chosen : 'All';
      const shown = found.filter((e) => pickupsOf(e, whose).length);
      // Found by a name on any day, or days of several months.
      const month = Boolean(words) || new Set(shown.map((e) => e.day.slice(0, 7))).size > 1;
      const rows = shown.length ? <LongList key={(words || days.from + days.to) + whose} items={shown} first={50}>{(e) => <StockRow key={e.id} entry={e} owners={owners} whose={whose} month={month} />}</LongList>
        : <Empty icon={Package} title={t('Nothing here')} text={t('Tap the date at the top to choose other days.')} />;
      return <>
        {!words && <StockTotals entries={found} owners={owners} />}
        {found.length ? owners && !words ? <TabsCard label={t('Whose')} options={[['All', t('All')], ['Mine', t('Only mine')], ['Shared', t('Partnership')]]} value={chosen} onChange={setChosen}>{rows}</TabsCard> : <Panel className="py-1.5!">{rows}</Panel>
          : words ? <Empty icon={SearchX} title={t('Nothing found')} text={t('Try another name.')} />
            : <Empty icon={Package} title={t('No stock on these days')} text={t('Tap the date at the top to choose other days.')} />}
      </>;
    }}</QueryState>
  </Page>;
}
