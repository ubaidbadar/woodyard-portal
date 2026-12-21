import { Card } from '../../ui';
import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import QueryState from './query_state';
import { kg, formatNumber } from './format';
import type { Warehouse } from './types';

export default function Warehouses({ base, kgPerMunn }: { base: string; kgPerMunn: number }) {
  const query = useFirebaseCollection<Warehouse>(base + '/warehouses');
  return <div className="space-y-6">
    <h1>Warehouses</h1>
    <QueryState query={query}>{rows => <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {rows.length === 0 && <Card>No warehouses yet.</Card>}
      {rows.map(row => <Card key={row.id} className="space-y-3"><div><h2 className="h4">{row.name}</h2><p className="text-sm text-muted">{row.city}</p></div>
        <div className="border-t border-border pt-3"><p className="text-sm text-muted">Stock</p><p className="h3 tabular-nums">{kg(row.stockKg)}</p><p className="text-sm text-muted">{formatNumber((row.stockKg ?? 0) / kgPerMunn)} munn</p></div>
        {row.inCharge && <p className="text-sm text-muted">In charge: {row.inCharge}</p>}
      </Card>)}
    </div>}</QueryState>
  </div>;
}
