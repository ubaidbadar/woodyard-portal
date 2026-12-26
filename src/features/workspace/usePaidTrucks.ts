import { toTruck } from '../../data/read';
import { paidOf } from '../../data/truck_money';
import { useRecords, useWorkspace } from './workspace';

/** Every truck, newest saved first, and how much of each its buyer has paid. */
export default function usePaidTrucks() {
  const { byId } = useWorkspace();
  const query = useRecords('trucks', toTruck, { order: 'createdAt', descending: true });
  return { ...query, data: query.data && { trucks: query.data, paid: paidOf(query.data, (id) => byId.get(id)?.balance ?? 0) } };
}
