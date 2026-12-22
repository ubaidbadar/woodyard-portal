import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firestore';
import useFirestore from './useFirestore';

/** One live document; null when it does not exist. */
export default function useDocument<T>(path: string | null, map: (doc: { id: string }) => T) {
  return useFirestore<T | null>(path, (next, error) =>
    onSnapshot(doc(db, path!), (found) => {
      // Without internet a document this browser has never seen looks missing. Only the server can say that it is.
      if (!found.exists() && found.metadata.fromCache) return;
      next(found.exists() ? map({ ...found.data({ serverTimestamps: 'estimate' }), id: found.id }) : null);
    }, error));
}
