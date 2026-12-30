import { Plus, ReceiptText } from 'lucide-react';
import { fold } from '../../data/names';
import { sum } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { EntryRows } from '../records/entry_parts';
import DayList from '../shared/day_list';
import IconButton from '../shared/icon_button';
import { Panel, Summary } from '../shared/parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

/** The expenses of the chosen days, newest first. A tap opens one, where a wrong one is cancelled. */
export default function ExpenseList() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const query = useEntries({ where: [['kind', '==', 'Expense']] });
  const all = (query.data ?? []).filter((e) => e.status !== 'Cancelled' && workspace.mine(e)).sort((a, b) => b.day.localeCompare(a.day));
  return <DayList title="Expenses" back="/more" query={query} shape="total" all={all} one="expense" many="expenses" hint="Search expenses" has={(e, words) => fold(`${e.title} ${e.detail}`).includes(words)}
    actions={() => workspace.can('AddExpenses') && <IconButton icon={Plus} to="/expense" label={t('Add expense')} />}
    icon={ReceiptText} none={['No expenses yet', 'Every expense you save shows here.']} noneNow="Nothing here">{(shown) => <>
      <Summary label={t('Total expenses')} value={moneyFor(workspace, 'SeeMoneyTotals', sum(shown, (e) => Math.abs(e.amount)))} />
      <Panel rows><EntryRows entries={shown} dates /></Panel>
    </>}</DayList>;
}
