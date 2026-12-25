import { useEffect, useState } from 'react';

/** Long enough for a good connection. */
const WAIT = 1500;

/** What a query found, or undefined while it is on the way. When it takes too long or cannot be read, an empty list: no reason to stop a new entry. */
export default function useSoon<T>(query: { data?: T[]; error?: string }): T[] | undefined {
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), WAIT);
    return () => window.clearTimeout(timer);
  }, []);
  return query.data ?? (late || query.error ? [] : undefined);
}
