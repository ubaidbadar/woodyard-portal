import { minutes } from '../../data/format';
import type { Person } from '../../data/model';
import { partnerRows } from '../../data/truck_money';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { useEntries } from '../workspace/workspace';

/** A partner's share of every truck and stock in, newest first. */
export default function usePartnerRows(p: Person) {
  const query = usePaidTrucks();
  const entries = useEntries({ where: [['personIds', 'array-contains', p.id]] });
  const stockIns = entries.data && [...entries.data].sort((a, b) => minutes(b.time) - minutes(a.time));
  return { ...query, error: query.error ?? entries.error, data: query.data && stockIns && partnerRows(p, query.data.trucks, query.data.paid, stockIns) };
}
