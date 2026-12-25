import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import useFields from './useFields';

it('changes only the boxes it is given, also two at once, and `set` stays the same', () => {
  const { result } = renderHook(() => useFields({ name: 'Ali', phone: '', city: 'Lahore' }));
  const set = result.current[1];
  act(() => { set({ phone: '0300' }); set({ city: 'Kasur' }); });
  expect(result.current[0]).toEqual({ name: 'Ali', phone: '0300', city: 'Kasur' });
  expect(result.current[1]).toBe(set);
});
