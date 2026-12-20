import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import type { Warehouse, Person } from './types';

export function useFirebaseData(base: string) {
  const warehouses = useFirebaseCollection<Warehouse>(base + '/warehouses');
  const workshops = useFirebaseCollection<Person>(base + '/workshops', { order: 'nameLower' });
  return { warehouses, workshops };
}
