import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowDownToLine, Package, Plus, SearchX } from 'lucide-react';
import { between, inDays, monthOf, type Days } from '../../data/days';
import { dayMonth, isDay, munn, num, rs, today } from '../../data/format';
import { namesMatch, fold } from '../../data/names';
import { sourceName, sum, type Entry } from '../../data/model';
import { costPerMunn, stockCost } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { DaysText } from '../shared/days_sheet';
import Page from '../shared/page';
import { Empty, Metric, Panel, QueryState, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

/** The stock of the chosen days, newest first, with all it cost. The days are in the address, so coming back keeps them. */
export default function StockList() {
  const { t } = useLanguage();
  const { mine, can, byId } = useWorkspace();
  const [text, setText] = useState('');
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
    {can('AddStockIn') && <Link to="/stock-in" className="btn btn-icon head-icon" aria-label={t('Stock in')} title={t('Stock in')}><Plus aria-hidden="true" /></Link>}
  </>} before={all.length > 0 && <DaysText all days={days} onPick={(next) => setParams({ from: next.from, to: next.to }, { replace: true })} marked={new Set(all.map((e) => e.day))} button={show} />}>
    <QueryState query={query} shape="rows">{() => {
      const found = words ? all.filter(about) : during(days);
      if (!all.length) return <Empty icon={Package} title={t('No stock yet')} text={t('Every stock in you save shows here.')} />;
      return <>
        {!words && <Totals entries={found} />}
        {found.length ? <Rows key={words || days.from + days.to} entries={found} />
          : words ? <Empty icon={SearchX} title={t('Nothing found')} text={t('Try another name.')} />
            : <Empty icon={Package} title={t('No stock on these days')} text={t('Tap the date at the top to choose other days.')} />}
      </>;
    }}</QueryState>
  </Page>;
}

/** What came and all that it cost, then what the cost is made of. */
function Totals({ entries }: { entries: Entry[] }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const costs = entries.map(stockCost);
  const kg = sum(costs, (c) => c.kg);
  const total = sum(costs, (c) => c.total);
  const money = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const parts = [['Sawdust', sum(costs, (c) => c.sawdust)], ['Wages', sum(costs, (c) => c.wages)], ['Expenses', sum(costs, (c) => c.other)]] as const;
  // All three in one size, also when only one of them is long.
  const tight = parts.some(([, amount]) => money(amount).length > 10) && 'tight';
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-3">
      <Metric label={t('Collected')} value={`${munn(kg)} ${t('munn')}`} note={`${num(kg)} ${t('kg')}`} tone="good" />
      <Metric label={t('Total cost')} value={money(total)} note={workspace.can('SeeMoneyTotals') ? `${rs(costPerMunn(total, kg))} ${t('per munn')}` : undefined} />
    </div>
    <div className="grid grid-cols-3 gap-3">
      {parts.map(([label, amount]) => <Metric key={label} small={tight || true} label={t(label)} value={money(amount)} />)}
    </div>
  </div>;
}

function Rows({ entries }: { entries: Entry[] }) {
  const { t } = useLanguage();
  const [shown, setShown] = useState(50);
  return <Panel className="py-1.5!">
    {entries.slice(0, shown).map((e) => <Row key={e.id} entry={e} />)}
    {entries.length > shown && <button type="button" className="btn btn-ghost my-1.5 w-full" onClick={() => setShown(shown + 50)}>{t('Show more')}</button>}
  </Panel>;
}

/** The weight, the day and who it came from (the first name and how many more); at the end all it cost, and how much of that was expenses. */
function Row({ entry: e }: { entry: Entry }) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { byId, can } = useWorkspace();
  const cost = stockCost(e);
  const [first = '', ...others] = [...new Set(e.pickups.map((p) => t(sourceName(p, byId))))];
  return <Link to={`/stock-ins/${e.id}`} replace={open.startsWith('/stock-ins/')} className="row" aria-current={open === `/stock-ins/${e.id}` || undefined}>
    <span className="icon-tile"><ArrowDownToLine aria-hidden="true" /></span>
    <RowText title={`${munn(cost.kg)} ${t('munn')}`} detail={<bdi>{dayMonth(e.day)} · {first}{others.length > 0 && ` +${others.length}`}</bdi>} />
    {can('SeeMoneyTotals') && <span className="text-end"><span className="amount block text-sm text-ink">{rs(cost.total)}</span>{cost.other > 0 && <span className="sub text-xs">{t('Expenses')} <span className="amount font-normal">{rs(cost.other)}</span></span>}</span>}
  </Link>;
}
