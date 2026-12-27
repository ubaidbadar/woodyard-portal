import type { StockSum } from '../../data/lots';
import { munn, num, rs } from '../../data/format';
import { sum, type Entry } from '../../data/model';
import { costPerMunn, mineAndShared, stockCost } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import SplitBar, { Dot } from '../shared/split_bar';
import { moneyFor, useWorkspace } from '../workspace/workspace';

/** All in one card: what came and what it cost; with `owners`, how much of both is only yours and how much is shared; then what the cost is made of. */
export default function StockTotals({ entries, owners }: { entries: Entry[]; owners: boolean }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const costs = entries.map(stockCost);
  const kg = sum(costs, (c) => c.kg);
  const total = sum(costs, (c) => c.total);
  const { mine, shared } = mineAndShared(entries);
  const seesMoney = workspace.can('SeeMoneyTotals');
  const parts = ([['Sawdust', sum(costs, (c) => c.sawdust)], ['Wages', sum(costs, (c) => c.wages)], ['Expenses', sum(costs, (c) => c.other)]] as const).filter(([, amount]) => amount > 0);
  const figure = (label: string, value: string, note: string | false, tone = 'text-ink') => <p className="min-w-0 text-[0.8125rem] text-muted">
    <span>{t(label)}</span><b className={`amount block text-start text-[1.375rem] leading-snug font-extrabold ${tone}`}>{value}</b>{note}
  </p>;
  const owner = (label: string, look: string, part: StockSum) => <li className="grid grid-cols-[1.2fr_1fr_1fr] items-baseline gap-2">
    <span className="truncate text-body"><Dot look={look} />{t(label)}</span>
    <span className="text-end text-muted"><span className="amount font-medium">{munn(part.kg)}</span> {t('munn')}</span>
    <span className="amount text-end text-ink">{moneyFor(workspace, 'SeeMoneyTotals', part.cost)}</span>
  </li>;
  return <Card className="space-y-3.5">
    <div className="grid grid-cols-2 gap-3">
      {figure('Collected', `${munn(kg)} ${t('munn')}`, `${num(kg)} ${t('kg')}`, 'text-accent')}
      {figure('Total cost', moneyFor(workspace, 'SeeMoneyTotals', total), seesMoney && `${rs(costPerMunn(total, kg))} ${t('per munn')}`)}
    </div>
    {owners && <>
      <SplitBar parts={[['bg-action', mine.kg], ['bg-shared', shared.kg]]} />
      <ul className="space-y-1 text-sm">{owner('Only mine', 'bg-action', mine)}{owner('Partnership', 'bg-shared', shared)}</ul>
    </>}
    {/* Only sawdust is the total itself, so there is nothing to tell. */}
    {seesMoney && parts.length > 1 && <ul className="grid auto-cols-fr grid-flow-col gap-2 border-t border-line pt-2.5 text-[0.8125rem] text-muted">
      {parts.map(([label, amount]) => <li key={label} className="min-w-0"><span className="block truncate">{t(label)}</span><b className="amount block text-start text-sm font-semibold text-ink">{rs(amount)}</b></li>)}
    </ul>}
  </Card>;
}
