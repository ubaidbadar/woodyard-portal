import { withTruck } from '../../data/lots';
import { sum, type Pickup, type Truck, type Warehouse } from '../../data/model';
import { weightKg, type WeightUnit } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import { STOCK, toShared, type Purchase } from './stock_rows';

/** What of this the warehouses have; what a truck being changed took is back before it leaves again. */
export function usePlaces(old?: Truck): Warehouse[] {
  const { warehouses } = useWorkspace();
  return warehouses.map((w) => (w.id === old?.warehouseId ? withTruck(w, old) : w));
}

/** What the rows of "Picked up from" come to: your own stock, and what was bought at the workshops. */
export default function useTruckLoad(rows: Purchase[], unit: WeightUnit, old?: Truck) {
  const { byId } = useWorkspace();
  const stockRow = rows.find((row) => row.id === STOCK);
  const own = stockRow ? weightKg({ ...stockRow, unit }) : 0;
  const bought = rows.filter((row) => row.id !== STOCK);
  /** One for each row, also those without a weight. */
  const each: Record<string, Pickup> = Object.fromEntries(bought.map((row) => [row.id, toShared(row, unit, byId, old?.pickups)]));
  const pickups = Object.values(each).filter((p) => p.kg > 0);
  return { own, bought, each, pickups, kg: own + sum(pickups, (p) => p.kg) };
}
