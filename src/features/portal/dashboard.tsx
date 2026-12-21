import { Card } from '../../ui';
import { useFirebaseData } from './useFirebaseData';
import { kg, money, advanceLeft } from './format';
import type { Business } from './types';
import QueryState from './query_state';

export default function Dashboard({ base, business }: { base: string; business: Business }) {
  const { warehouses, workshops } = useFirebaseData(base);
  return <div className="space-y-6">
    <div><h1>Overview</h1><p className="mt-1 text-muted">Your current stock and business balances.</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Card className="space-y-2"><p className="text-sm text-muted">Cash in hand</p><h2 className="h3 tabular-nums">{money(business.cash)}</h2></Card>
      <QueryState query={warehouses}>{rows => <Card className="space-y-2"><p className="text-sm text-muted">Total stock</p><h2 className="h3 tabular-nums">{kg(rows.reduce((sum, row) => sum + (row.stockKg ?? 0), 0))}</h2><p className="text-sm text-muted">{rows.length} warehouses</p></Card>}</QueryState>
      <QueryState query={workshops}>{rows => <Card className="space-y-2"><p className="text-sm text-muted">Workshop advances outstanding</p><h2 className="h3 tabular-nums">{money(rows.reduce((sum, row) => sum + Math.max(0, advanceLeft(row)), 0))}</h2><p className="text-sm text-muted">{rows.length} workshops</p></Card>}</QueryState>
    </div>
    <h2 className="h4">Warehouses</h2>
    <QueryState query={warehouses}>{rows => <Card padding="none" className="divide-y divide-border">
      {rows.length === 0 && <p className="p-5 text-muted">No warehouses yet.</p>}
      {rows.map(row => <div className="flex items-center justify-between gap-4 p-5" key={row.id}><div><p className="font-semibold">{row.name}</p><p className="text-sm text-muted">{row.city}</p></div><p className="font-semibold tabular-nums">{kg(row.stockKg)}</p></div>)}
    </Card>}</QueryState>
  </div>;
}
