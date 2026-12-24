import { useEffect, useState } from 'react';
import { today } from '../../data/format';
import { recentStockIns } from '../../data/habits';
import { useEntries } from '../workspace/workspace';

/** Long enough for a good connection; without one the page starts with the plain lists. */
const WAIT = 1500;

/** The last stock ins, or undefined while they are on the way. Not being able to read them is no reason to stop a new one. */
export default function useStockHistory() {
  const query = useEntries({ order: 'createdAt', descending: true, count: 300 });
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), WAIT);
    return () => window.clearTimeout(timer);
  }, []);
  if (query.data) return recentStockIns(query.data, today());
  return late || query.error ? [] : undefined;
}
