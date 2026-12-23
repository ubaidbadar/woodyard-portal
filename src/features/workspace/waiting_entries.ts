import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../config/firestore';
import type { Entry } from '../../data/model';
import { toEntry } from '../../data/read';
import { pendingStore } from '../../data/sync';
import useOnline from '../../hooks/useOnline';
import { useStore } from '../../utils/store';
import { useEntryWords, useWorkspace } from './workspace';

/** Entries that are saved in this browser and still have to reach the server, also after a reload. */
export default function useWaitingEntries(): Entry[] {
  const { base } = useWorkspace();
  const online = useOnline();
  const sending = useStore(pendingStore) > 0;
  const words = useEntryWords();
  const [waiting, setWaiting] = useState<Entry[]>([]);
  const look = !online || sending;
  if (!look && waiting.length) setWaiting([]);
  useEffect(() => {
    if (!look) return;
    return onSnapshot(query(collection(db, `${base}/entries`), orderBy('createdAt', 'desc'), limit(50)), { includeMetadataChanges: true },
      (found) => setWaiting(found.docs.filter((d) => d.metadata.hasPendingWrites).map((d) => toEntry({ ...d.data({ serverTimestamps: 'estimate' }), id: d.id }))), () => {});
  }, [base, look]);
  return waiting.map(words);
}
