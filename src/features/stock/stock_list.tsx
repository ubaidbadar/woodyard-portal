import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowDownToLine, Plus, Search } from 'lucide-react';
import { dayMonth, munn, rs, today } from '../../data/format';
import { namesMatch, fold } from '../../data/names';
import { sourceName, sum, type Entry } from '../../data/model';
import { stockCost } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Panel, QueryState, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

/** Every stock in that was saved, newest first, with all it cost. One opens in full. */
export default function StockList() {
  const { t } = useLanguage();
  const { mine, can, byId } = useWorkspace();
  const [text, setText] = useState('');
  const [shown, setShown] = useState(50);
  const query = useEntries({ where: [['kind', '==', 'StockIn']] });
  const words = fold(text);
  const about = (e: Entry) => [...e.pickups.map((p) => p.workshopId), ...e.labourerIds].some((id) => { const p = byId.get(id); return p && namesMatch(p.names, words); }) || e.pickups.some((p) => fold(p.seller ?? '').includes(words));
  const all = (query.data ?? []).filter((e) => e.status !== 'Cancelled' && mine(e)).sort((a, b) => b.day.localeCompare(a.day));
  const found = words ? all.filter(about) : all;
  return <Page title={t('Stock list')} back="/more" actions={can('AddStockIn') && <Link to="/stock-in" className="btn btn-icon head-icon" aria-label={t('Stock in')} title={t('Stock in')}><Plus aria-hidden="true" /></Link>}>
    <TextField type="search" icon={Search} aria-label={t('Search')} placeholder={t('Workshop or labourer')} value={text} onText={setText} />
    <QueryState query={query} shape="rows">{() => found.length === 0 ? <Empty icon={ArrowDownToLine} title={t(words ? 'Nothing found' : 'No stock yet')} text={t(words ? 'Try another name.' : 'Every stock in you save shows here.')} /> : <>
      {!words && <Month entries={all.filter((e) => e.day.startsWith(today().slice(0, 7)))} />}
      <Panel className="py-1.5!">
        {found.slice(0, shown).map((e) => <Row key={e.id} entry={e} />)}
        {found.length > shown && <button type="button" className="btn btn-ghost my-1.5 w-full" onClick={() => setShown(shown + 50)}>{t('Show more')}</button>}
      </Panel>
    </>}</QueryState>
  </Page>;
}

function Month({ entries }: { entries: Entry[] }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const costs = entries.map(stockCost);
  const money = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const part = (label: string, amount: number) => <span className="min-w-0"><span className="block">{t(label)}</span><b className="amount block text-start text-[0.9375rem]">{money(amount)}</b></span>;
  return <section className="banner p-4!">
    <p className="text-sm">{t('Collected this month')}</p>
    <div className="flex items-baseline justify-between gap-3"><p className="amount text-start text-[1.75rem] font-extrabold tracking-tight">{munn(sum(costs, (c) => c.kg))} <span className="text-base">{t('munn')}</span></p><p className="amount text-lg font-bold">{money(sum(costs, (c) => c.total))}</p></div>
    <div className="mt-2.5 grid grid-cols-3 gap-2 text-[0.8125rem]">{part('Sawdust', sum(costs, (c) => c.sawdust))}{part('Wages', sum(costs, (c) => c.wages))}{part('Expenses', sum(costs, (c) => c.other))}</div>
  </section>;
}

/** The weight, the day and who it came from; at the end all it cost, and how much of that was expenses. */
function Row({ entry: e }: { entry: Entry }) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { byId, can } = useWorkspace();
  const cost = stockCost(e);
  const from = [...new Set(e.pickups.map((p) => t(sourceName(p, byId))))].join(', ');
  return <Link to={`/stock-ins/${e.id}`} replace={open.startsWith('/stock-ins/')} className="row" aria-current={open === `/stock-ins/${e.id}` || undefined}>
    <span className="icon-tile"><ArrowDownToLine aria-hidden="true" /></span>
    <RowText title={`${munn(cost.kg)} ${t('munn')}`} detail={<bdi>{dayMonth(e.day)} · {from}</bdi>} />
    {can('SeeMoneyTotals') && <span className="text-end"><span className="amount block text-sm text-ink">{rs(cost.total)}</span>{cost.other > 0 && <span className="sub text-xs">{t('Expenses')} <span className="amount font-normal">{rs(cost.other)}</span></span>}</span>}
  </Link>;
}
