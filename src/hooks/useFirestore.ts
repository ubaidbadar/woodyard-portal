import { useEffect, useEffectEvent, useState } from 'react';
import { firebaseMessage } from '../auth/firebase_error';
import { validateSession } from '../auth/session';

export interface FirebaseQuery<T> {
  data?: T;
  loading: boolean;
  error?: string;
  refetch: () => void;
}

/** Central listener lifecycle, race protection and retry; the key identifies the exact requested data. */
export default function useFirestore<T>(
  key: string | null,
  subscribe: (next: (data: T) => void, error: (error: unknown) => void) => () => void,
): FirebaseQuery<T> {
  const [attempt, setAttempt] = useState(0);
  const requestKey = key === null ? null : JSON.stringify([key, attempt]);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string } | null>(null);
  // Forget the previous snapshot even if access returns before the next snapshot arrives.
  if (result && result.key !== requestKey) setResult(null);
  const start = useEffectEvent(subscribe);

  useEffect(() => {
    if (requestKey === null) return;
    let active = true;
    const fail = (error: unknown) => {
      if (!active) return;
      setResult({ key: requestKey, error: firebaseMessage(error) });
      void validateSession().catch(() => {});
    };
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = start((data) => {
        if (active) setResult({ key: requestKey, data });
      }, fail);
    } catch (error) {
      fail(error);
    }
    return () => { active = false; unsubscribe?.(); };
  }, [requestKey]);

  const current = result?.key === requestKey ? result : undefined;
  return {
    data: current?.data, error: current?.error,
    loading: requestKey !== null && !current,
    refetch: () => setAttempt((previous) => previous + 1),
  };
}
