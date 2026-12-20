import { Card, Badge } from '../../ui';
import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import QueryState from './query_state';
import { money, kg } from './format';
import type { Entry } from './types';

export default function DayBook({ base }: { base: string }) {
  const result = useFirebaseCollection<Entry>(base + '/entries', { order: 'createdAt', descending: true, count: 100 });
  return <div className="space-y-5">
    <div><h1>Day book</h1><p className="mt-1 text-muted">Latest 100 recorded entries</p></div>
    <QueryState query={result}>{rows => <Card padding="none" className="divide-y divide-border">
      {rows.length === 0 && <p className="p-5 text-muted">No entries yet.</p>}
      {rows.map(row => <div className="flex items-start justify-between gap-3 p-4" key={row.id}>
        <div><p className="font-semibold">{row.title}</p><p className="text-sm text-muted">{row.day} {row.time}</p><p className="text-sm text-body">{row.detail}</p>{row.status === 'Cancelled' && <Badge>Cancelled</Badge>}</div>
        <div className="text-right whitespace-nowrap"><p className="font-semibold tabular-nums">{money(row.amount)}</p>{Boolean(row.weightKg) && <p className="text-sm text-muted">{kg(row.weightKg)}</p>}</div>
      </div>)}
    </Card>}</QueryState>
  </div>;
}
