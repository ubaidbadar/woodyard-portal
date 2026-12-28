import { useEffect, useState } from 'react';
import type { WeightUnit } from '../shared/fields';
import { inUnit, type WeightCells } from './weights';

/** Long enough to notice a wrong tap. */
const UNDO_TIME = 6000;

interface Rows<T> {
  rows: T[];
  unit: WeightUnit;
  /** The first row just added: its weight box takes the cursor. */
  added: string;
  /** The row taken away a moment ago and where it stood, for "Undo". */
  gone?: { row: T; at: number };
}

/**
 * The rows of Stock in and Send truck: a weight for each workshop or buyer, typed in one unit for the whole page. What
 * changes them stays the same from one digit to the next, so only the row that is typed in is drawn again.
 */
export default function useWeightRows<T extends WeightCells>(start: () => T[]) {
  const [{ rows, unit, added, gone }, setList] = useState<Rows<T>>(() => ({ rows: start(), unit: 'Kg', added: '' }));
  useEffect(() => {
    if (!gone) return;
    const timer = window.setTimeout(() => setList((list) => ({ ...list, gone: undefined })), UNDO_TIME);
    return () => window.clearTimeout(timer);
  }, [gone]);
  return {
    rows, unit, added,
    removed: gone && !rows.some((row) => row.id === gone.row.id) ? gone.row : undefined,
    add: (fresh: T[]) => setList((list) => ({ ...list, rows: [...list.rows, ...fresh], added: fresh[0]?.id ?? '' })),
    /** These and no others. */
    put: (fresh: T[]) => setList((list) => ({ ...list, rows: fresh })),
    change: (next: T) => setList((list) => ({ ...list, rows: list.rows.map((row) => (row.id === next.id ? next : row)) })),
    remove: (row: T) => setList((list) => ({ ...list, gone: { row, at: list.rows.indexOf(row) }, rows: list.rows.filter((other) => other.id !== row.id) })),
    undo: () => setList(({ gone: back, ...list }) => (back ? { ...list, rows: [...list.rows.slice(0, back.at), back.row, ...list.rows.slice(back.at)] } : list)),
    changeUnit: (next: WeightUnit) => setList((list) => ({
      ...list, unit: next, rows: list.rows.map((row) => inUnit(row, list.unit, next)),
      // The removed row too: it may come back.
      gone: list.gone && { ...list.gone, row: inUnit(list.gone.row, list.unit, next) },
    })),
  };
}
