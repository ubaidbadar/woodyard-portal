import type { Truck, TruckDrop } from '../../data/model';
import type { WeightUnit } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import { isMany, soldDrop, spareKg, toDrop, usualRate, type DropRow } from './truck_rows';
import { personOf } from './weights';

/** What each buyer gets of the `kg` on the truck: all of it for one, his own weight for each of several on an older truck. */
export default function useTruckDrops(rows: DropRow[], unit: WeightUnit, kg: number, trucks: Truck[], old?: Truck): { drops: TruckDrop[]; usual: number[] } {
  const { byId } = useWorkspace();
  const many = isMany(old);
  const usual = rows.map((row) => usualRate(byId.get(personOf(row)), trucks));
  return { usual, drops: rows.map((row, i) => (many ? toDrop(row, unit, usual[i]!, old) : soldDrop(row, Math.max(0, kg - spareKg(old)), usual[i]!, old))) };
}
