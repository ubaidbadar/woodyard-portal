import useFirebaseCollection from '../../hooks/useFirebaseCollection';
import type { Warehouse, Person } from './types';

export const useWarehouses = (base: string) => useFirebaseCollection<Warehouse>(base + '/warehouses');
export const useDirectory = (path: string) => useFirebaseCollection<Person>(path, { order: 'nameLower' });
export const useRecentRecords = <T,>(path: string) => useFirebaseCollection<T>(path, {
  order: 'createdAt', descending: true, count: 100,
});
