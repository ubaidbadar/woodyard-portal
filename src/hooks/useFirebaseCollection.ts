import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { requireFirebase } from '../config/firebase';
import useFirestore from './useFirestore';

export interface CollectionOptions { order?: string; descending?: boolean; count?: number }

export default function useFirebaseCollection<T>(path: string | null, options: CollectionOptions = {}) {
  const { order, descending, count } = options;
  const key = path ? JSON.stringify([path, order, descending, count]) : null;
  return useFirestore<(T & { id: string })[]>(key, (next, error) => {
    if (!path) return () => {};
    const base = collection(requireFirebase().db, path);
    const source = query(base, ...(order ? [orderBy(order, descending ? 'desc' : 'asc')] : []), ...(count ? [limit(count)] : []));
    return onSnapshot(source, (snapshot) => next(snapshot.docs.map((item) => ({
      ...item.data() as T, id: item.id,
    }))), error);
  });
}
