import { collection, documentId, limit, onSnapshot, orderBy, query, where, type WhereFilterOp } from 'firebase/firestore';
import { db } from '../config/firestore';
import useFirestore, { type FirebaseQuery } from './useFirestore';

export interface CollectionOptions {
  where?: [field: string, op: WhereFilterOp, value: string | number][];
  order?: string;
  descending?: boolean;
  count?: number;
}
/** Use as a field name to filter on the document's own id. */
export const ID = '__id__';

/** One live list, each document turned into a record by `map`. A null path waits. */
export default function useCollection<T>(path: string | null, map: (doc: { id: string }) => T, options: CollectionOptions = {}): FirebaseQuery<T[]> {
  const { order, descending, count, where: rules = [] } = options;
  const key = path ? JSON.stringify([path, order, descending, count, rules]) : null;
  return useFirestore<T[]>(key, (next, error) => {
    const source = query(
      collection(db, path!), ...rules.map(([field, op, value]) => where(field === ID ? documentId() : field, op, value)),
      ...(order ? [orderBy(order, descending ? 'desc' : 'asc')] : []), ...(count ? [limit(count)] : []),
    );
    // A record saved here a moment ago has no server time yet; the estimate keeps it in its place.
    return onSnapshot(source, (found) => next(found.docs.map((item) => map({ ...item.data({ serverTimestamps: 'estimate' }), id: item.id }))), error);
  });
}
