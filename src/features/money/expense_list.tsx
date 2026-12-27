import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Plus, ReceiptText, SearchX } from 'lucide-react';
import { between, inDays, monthOf, type Days } from '../../data/days';
import { isDay, today } from '../../data/format';
import { fold } from '../../data/names';
import { sum } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { EntryRows } from '../records/entry_parts';
import { DaysText } from '../shared/days_sheet';
import IconButton from '../shared/icon_button';
import Page from '../shared/page';
import { Empty, Metric, Panel, QueryState } from '../shared/parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

/** The expenses of the chosen days, newest first. A tap opens one, where a wrong one is cancelled. */
export default function ExpenseList() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { mine, can } = workspace;
  const [text, setText] = useState('');
  const [params, setParams] = useSearchParams();
  const query = useEntries({ where: [['kind', '==', 'Expense']] });
  const words = fold(text);
  const all = (query.data ?? []).filter((e) => e.status !== 'Cancelled' && mine(e)).sort((a, b) => b.day.localeCompare(a.day));
  const [from, to] = [params.get('from') ?? '', params.get('to') ?? ''];
  const days = isDay(from) && isDay(to) ? between(from, to) : monthOf(all[0]?.day ?? today(), today());
  const during = (chosen: Days) => all.filter((e) => inDays(e.day, chosen));
  const show = (chosen: Days) => { const count = during(chosen).length; return count ? `${t('Show')} ${count} ${t(count === 1 ? 'expense' : 'expenses')}` : t('Show'); };
  return <Page title={t('Expenses')} back="/more" search={{ text, onText: setText, placeholder: t('Search expenses') }}
    actions={can('AddExpenses') && <IconButton icon={Plus} to="/expense" label={t('Add expense')} />}
    before={all.length > 0 && <DaysText all days={days} onPick={(next) => setParams({ from: next.from, to: next.to }, { replace: true })} marked={new Set(all.map((e) => e.day))} button={show} />}>
    <QueryState query={query} shape="rows">{() => {
      const shown = words ? all.filter((e) => fold(`${e.title} ${e.detail}`).includes(words)) : during(days);
      if (!all.length) return <Empty icon={ReceiptText} title={t('No expenses yet')} text={t('Every expense you save shows here.')} />;
      if (!shown.length) return words ? <Empty icon={SearchX} title={t('Nothing found')} text={t('Try another name.')} /> : <Empty icon={ReceiptText} title={t('Nothing here')} text={t('Tap the date at the top to choose other days.')} />;
      return <>
        <Metric label={t('Total expenses')} value={moneyFor(workspace, 'SeeMoneyTotals', sum(shown, (e) => Math.abs(e.amount)))} />
        <Panel className="py-1.5!"><EntryRows entries={shown} dates /></Panel>
      </>;
    }}</QueryState>
  </Page>;
}
