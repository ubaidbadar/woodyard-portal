import { Card } from '../../ui';
import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import QueryState from './query_state';
import { money } from './format';
import type { LedgerLine } from './types';

export default function Ledger({ path, name, onClose }: { path: string; name: string; onClose: () => void }) {
  const query = useFirebaseCollection<LedgerLine>(path + '/lines', { order: 'createdAt', descending: true, count: 100 });
  return <section className="space-y-4">
    <div className="flex items-center justify-between gap-4"><h2 className="h3">{name} · Ledger</h2><button className="btn btn-ghost" onClick={onClose}>Back to list</button></div>
    <QueryState query={query}>{rows => <Card padding="none" className="divide-y divide-border">
      {rows.length === 0 && <p className="p-5 text-muted">No ledger entries yet.</p>}
      {rows.map(row => <div key={row.id} className="flex items-center justify-between gap-4 p-4"><div><p className="font-semibold">{row.title}</p><p className="text-sm text-muted">{row.day} · {row.detail}</p></div><p className="font-semibold tabular-nums whitespace-nowrap">{money(row.change)}</p></div>)}
    </Card>}</QueryState>
  </section>;
}
