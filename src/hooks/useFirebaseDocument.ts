import { doc, onSnapshot } from 'firebase/firestore';
import { requireFirebase } from '../config/firebase';
import useFirestore from './useFirestore';

export default function useFirebaseDocument<T>(path: string | null) {
  return useFirestore<T | null>(path, (next, error) => {
    if (!path) return () => {};
    return onSnapshot(doc(requireFirebase().db, path), (snapshot) => {
      next(snapshot.exists() ? snapshot.data() as T : null);
    }, error);
  });
}
