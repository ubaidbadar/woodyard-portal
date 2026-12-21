import { useWarehouses } from './useFirebaseData';
import { kg } from './format';
import PageHeading from './page_heading';
import WarehouseList from './warehouse_list';
import QueryState from './query_state';

export default function Warehouses({ base, kgPerMunn }: { base: string; kgPerMunn: number }) {
  const query = useWarehouses(base);
  return <>
    <PageHeading title="Warehouses">Stock by location · 1 munn = {kg(kgPerMunn)}</PageHeading>
    <QueryState query={query}>{rows => <WarehouseList rows={rows} kgPerMunn={kgPerMunn} />}</QueryState>
  </>;
}
