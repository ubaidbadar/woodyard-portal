import { useState } from 'react';
import { Card, Input, Select } from '../../ui';
import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import QueryState from './query_state';
import Ledger from './ledger';
import { money, advanceLeft } from './format';
import type { Person } from './types';

export default function People({ base, workshops }: { base: string; workshops: boolean }) {
  const path = base + (workshops ? '/workshops' : '/people');
  const result = useFirebaseCollection<Person>(path, { order: 'nameLower' });
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  return <div className="space-y-5">
    <h1>{workshops ? 'Workshops' : 'People'}</h1>
    <QueryState query={result}>{rows => {
      const all = workshops ? rows : rows.filter(row => row.type !== 'Workshop');
      const current = all.find(row => row.id === selected);
      if (current) return <Ledger path={path + '/' + current.id} name={current.name ?? 'Person'} onClose={() => setSelected(null)} />;
      const cities = [...new Set(all.flatMap(row => row.city ? [row.city] : []))].sort();
      const filtered = all.filter(row =>
        (!city || row.city === city) && [row.name, row.city, row.phone, row.type].some(value => value?.toLowerCase().includes(search.toLowerCase())));
      return <>
        <div className="grid gap-3 sm:grid-cols-2"><Input label="Search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, phone or city" />
          <Select label="City" value={city} onChange={e => setCity(e.target.value)} options={[{ value: "", label: "All cities" }, ...cities.map(value => ({ value, label: value }))]} />
        </div>
        <Card padding="none" className="divide-y divide-border">
          {filtered.length === 0 && <p className="p-5 text-muted">No matching records.</p>}
          {filtered.map(row => <button key={row.id} onClick={() => setSelected(row.id)} className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-border cursor-pointer">
            <span><span className="block font-semibold">{row.name}</span><span className="block text-sm text-muted">{[row.city, workshops ? row.rate : row.type].filter(Boolean).join(' · ')}</span></span>
            <span className="text-right"><span className="block font-semibold tabular-nums">{money(workshops ? advanceLeft(row) : row.balance)}</span><span className="text-xs text-muted">{workshops ? 'Advance left' : 'Balance'}</span></span>
          </button>)}
        </Card>
      </>;
    }}</QueryState>
  </div>;
}
