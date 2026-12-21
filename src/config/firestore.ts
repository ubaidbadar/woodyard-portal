import { getFirestore } from 'firebase/firestore';
import { requireAuth } from './firebase';

export const db = getFirestore(requireAuth().app);
export { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
