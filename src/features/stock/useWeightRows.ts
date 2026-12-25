import { useEffect, useState } from 'react';
import type { WeightUnit } from '../shared/fields';
import { inUnit, type WeightCells } from './weights';

/** Long enough to notice a wrong tap. */
const UNDO_TIME = 6000;

/** The rows of Stock in and Send truck: a weight for each workshop or buyer, typed in one unit for the whole page. */
export default function useWeightRows<T extends WeightCells>(start: () => T[]) {
  const [rows, setRows] = useState(start);
  const [unit, setUnit] = useState<WeightUnit>('Kg');
  const [added, setAdded] = useState('');
  const [gone, setGone] = useState<{ row: T; at: number }>();
  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(() => setGone(undefined), UNDO_TIME);
    return () => window.clearTimeout(timer);
  }, [gone]);
  return {
    rows, unit,
    /** The first row just added: its weight box takes the cursor. */
    added,
    /** The row taken away a moment ago, for "Undo". */
    removed: gone && !rows.some((row) => row.id === gone.row.id) ? gone.row : undefined,
    add: (fresh: T[]) => { setRows([...rows, ...fresh]); setAdded(fresh[0]?.id ?? ''); },
    change: (next: T) => setRows(rows.map((row) => (row.id === next.id ? next : row))),
    remove: (row: T) => { setGone({ row, at: rows.indexOf(row) }); setRows(rows.filter((other) => other.id !== row.id)); },
    undo: () => { if (gone) setRows([...rows.slice(0, gone.at), gone.row, ...rows.slice(gone.at)]); setGone(undefined); },
    changeUnit: (next: WeightUnit) => {
      setRows(rows.map((row) => inUnit(row, unit, next)));
      // The removed row too: it may come back.
      if (gone) setGone({ ...gone, row: inUnit(gone.row, unit, next) });
      setUnit(next);
    },
  };
}
