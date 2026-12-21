import { useRecentRecords } from './useFirebaseData';
import QueryState from './query_state';
import PageHeading from './page_heading';
import HistoryList from './history_list';
import FilteredRecords from './filtered_records';
import { dayLabel } from './format';
import type { Entry } from './types';

export default function DayBook({ base }: { base: string }) {
  const result = useRecentRecords<Entry>(base + '/entries');
  return <>
    <PageHeading title="Day book">Latest 100 recorded entries</PageHeading>
    <QueryState query={result}>{rows =>
      <FilteredRecords rows={rows} field="Date" placeholder="Title, details or amount" newestFirst format={dayLabel}
        category={row => row.day} searchText={row => [row.title, row.detail, row.amount].join(' ')}>
        {filtered => <HistoryList rows={filtered} />}
      </FilteredRecords>}
    </QueryState>
  </>;
}
