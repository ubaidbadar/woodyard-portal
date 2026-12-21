import FilteredRecords from './filtered_records';
import RecordList from './record_list';
import PersonRow from './person_row';
import type { Person } from './types';
import usePortalNavigation from './usePortalNavigation';

export default function Directory({ rows, workshops }: { rows: (Person & { id: string })[]; workshops: boolean }) {
  const { openLedger } = usePortalNavigation();
  return <FilteredRecords rows={rows} field="City" placeholder="Name, phone or city"
    category={row => row.city} searchText={row => [row.name, row.city, row.phone, row.type].join(' ')}>
    {filtered => <RecordList rows={filtered} empty="No records yet.">
      {row => <PersonRow person={row} workshops={workshops} onOpen={openLedger} />}
    </RecordList>}
  </FilteredRecords>;
}
