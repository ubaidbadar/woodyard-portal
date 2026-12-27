import { toTruck } from '../../data/read';
import { paidDrops, paidOf } from '../../data/truck_money';
import { useRecords, useWorkspace } from './workspace';

/** Every truck, newest saved first, and how much of each its buyer has paid; `drops` has it for each buyer on the truck. */
export default function usePaidTrucks() {
  const { byId } = useWorkspace();
  const owes = (id: string) => byId.get(id)?.balance ?? 0;
  const query = useRecords('trucks', toTruck, { order: 'createdAt', descending: true });
  return { ...query, data: query.data && { trucks: query.data, paid: paidOf(query.data, owes), drops: paidDrops(query.data, owes) } };
}
