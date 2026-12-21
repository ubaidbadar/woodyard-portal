import { useDeferredValue, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Input, Select } from '../../ui';

interface Props<T> {
  rows: T[];
  placeholder: string;
  field: string;
  category: (row: T) => string | undefined;
  searchText: (row: T) => string;
  format?: (value: string) => string;
  newestFirst?: boolean;
  children: (rows: T[]) => ReactNode;
}

export default function FilteredRecords<T>({ rows, placeholder, field, category, searchText, format, newestFirst, children }: Props<T>) {
  const [search, setSearch] = useState('');
  const [choice, setChoice] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());
  const values = [...new Set(rows.map(category).filter((value): value is string => Boolean(value)))].sort();
  const selected = values.includes(choice) ? choice : '';
  const options = (newestFirst ? values.reverse() : values).map(value => ({ value, label: format?.(value) ?? value }));
  const filtered = rows.filter(row => (!selected || category(row) === selected) &&
    (!query || searchText(row).toLowerCase().includes(query)));

  return <>
    <div className="filter-bar">
      <Input label="Search" type="search" icon={Search} value={search} onChange={e => setSearch(e.target.value)} placeholder={placeholder} />
      <Select label={field} value={selected} onChange={e => setChoice(e.target.value)}
        options={[{ value: '', label: field === 'City' ? 'All cities' : 'All dates' }, ...options]} />
    </div>
    <div className="flex items-center justify-between gap-3 text-sm text-muted">
      <span role="status">{filtered.length} of {rows.length} records</span>
      {(search || selected) && <button className="btn btn-text text-accent" onClick={() => {
        setSearch(''); setChoice('');
      }}>Clear filters</button>}
    </div>
    <div key={JSON.stringify([query, selected])}>
      {rows.length && !filtered.length ? <p role="status" className="py-6 text-center text-muted">No matches. Change the search or clear your filters.</p>
        : children(filtered)}
    </div>
  </>;
}
