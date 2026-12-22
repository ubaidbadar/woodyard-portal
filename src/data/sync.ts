import { firebaseMessage } from '../auth/firebase_error';
import { languageStore } from '../i18n/language';
import { toast } from '../ui/toast';
import { createStore } from '../utils/store';

/** Saves the server has not confirmed yet. Firestore keeps them in this browser and sends them by itself. */
export const pendingStore = createStore(0);

/**
 * Waits for the server only while there is internet, and never longer than a few seconds: without a signal the
 * record is already saved here. A save the server refuses later is still reported.
 */
export async function confirmSave(save: Promise<unknown>) {
  pendingStore.set((n) => n + 1);
  let left = false;
  const done = save.then(() => null, (error: unknown) => {
    if (left) toast.error(languageStore.get().t(firebaseMessage(error)));
    return error ?? new Error('Not saved');
  }).finally(() => pendingStore.set((n) => n - 1));
  const wait = new Promise<null>((resolve) => window.setTimeout(() => { left = true; resolve(null); }, navigator.onLine ? 8000 : 0));
  const error = await Promise.race([done, wait]);
  if (error) throw error;
}
