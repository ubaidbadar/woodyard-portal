import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import useWeightRows from './useWeightRows';

vi.mock('../../config/firestore', () => ({ db: {} }));

const row = (id: string, kg = '') => ({ id, munn: '', kg });

it('a removed row comes back where it stood, in the unit chosen since', () => {
  const { result } = renderHook(() => useWeightRows(() => [row('ali'), row('noor', '80'), row('hamid')]));
  act(() => result.current.remove(result.current.rows[1]!));
  expect(result.current.rows.map((r) => r.id)).toEqual(['ali', 'hamid']);
  expect(result.current.removed?.id).toBe('noor');
  act(() => result.current.changeUnit('Munn'));
  act(() => result.current.undo());
  expect(result.current.rows.map((r) => r.id)).toEqual(['ali', 'noor', 'hamid']);
  expect(result.current.rows[1]).toEqual({ id: 'noor', munn: '2', kg: '' });
  expect(result.current.removed).toBeUndefined();
});

it('typing in one row leaves the other rows and what changes them as they were', () => {
  const { result } = renderHook(() => useWeightRows(() => [row('ali'), row('noor')]));
  const { change, remove, rows } = result.current;
  act(() => change(row('ali', '40')));
  expect(result.current.rows).toEqual([row('ali', '40'), row('noor')]);
  expect(result.current.rows[1]).toBe(rows[1]);
  expect(result.current.change).toBe(change);
  expect(result.current.remove).toBe(remove);
  act(() => result.current.add([row('hamid'), row('cash-1')]));
  expect(result.current.added).toBe('hamid');
});
