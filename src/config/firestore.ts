import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { requireAuth } from './firebase';

/** Records are also kept in this browser, so pages open at once and entries can be added without internet, like on the phone. */
export const db = initializeFirestore(requireAuth().app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
