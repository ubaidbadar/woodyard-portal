import { useSyncExternalStore } from 'react';

const listen = (changed: () => void) => {
  window.addEventListener('online', changed);
  window.addEventListener('offline', changed);
  return () => { window.removeEventListener('online', changed); window.removeEventListener('offline', changed); };
};

/** Whether this device has internet right now. */
export default function useOnline() {
  return useSyncExternalStore(listen, () => navigator.onLine, () => true);
}
