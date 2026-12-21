import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firestore';
import useFirestore from './useFirestore';

export default function useFirebaseDocument<T>(path: string | null) {
  return useFirestore<T | null>(path, (next, error) => {
    if (!path) return () => {};
    return onSnapshot(doc(db, path), (snapshot) => {
      next(snapshot.exists() ? snapshot.data() as T : null);
    }, error);
  });
}
