import { ArrowRight, Layers, Wallet } from 'lucide-react';
import { useWarehouses } from './useFirebaseData';
import usePortalNavigation from './usePortalNavigation';
import { kg, money, munn, countLabel } from './format';
import QueryState from './query_state';
import PageHeading from './page_heading';
import Metric from './metric';
import AdvanceMetric from './advance_metric';
import WarehouseList from './warehouse_list';

export default function Dashboard({ base, cash, kgPerMunn }: { base: string; cash?: number; kgPerMunn: number }) {
  const warehouses = useWarehouses(base);
  const { visit } = usePortalNavigation();
  return <>
    <PageHeading title="Overview">Current stock and balances</PageHeading>
    <div className="metric-grid">
      <QueryState query={warehouses} shape="metric">{rows => {
        const total = rows.reduce((sum, row) => sum + (row.stockKg ?? 0), 0);
        return <Metric label="Total stock" value={munn(total, kgPerMunn)} icon={Layers} featured>
          {kg(total)} · {countLabel(rows.length, 'warehouse')}
        </Metric>;
      }}</QueryState>
      <Metric label="Cash in hand" value={money(cash)} icon={Wallet}>Current cash balance</Metric>
      <AdvanceMetric base={base} />
    </div>
    {!warehouses.error && <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="h4">Warehouses</h2>
        <button className="btn btn-ghost text-accent" onClick={() => visit('warehouses')}>
          View all <ArrowRight aria-hidden="true" />
        </button>
      </div>
      <QueryState query={warehouses}>{rows => <WarehouseList rows={rows.slice(0, 5)} kgPerMunn={kgPerMunn} />}</QueryState>
    </section>}
  </>;
}
