import { expect, it } from 'vitest';
import { munnExact, numberText, typed } from './format';

it('takes numbers the way people type and paste them, and nothing else', () => {
  expect(['1,200', '120.55', '۱۲۰', '٤٥٫٥', 'Rs 1,500', ' 40 ', ''].map(numberText)).toEqual(['1,200', '120.55', '120', '45.5', '1,500', '40', '']);
  expect(['-5', 'abc', '12 munn 5', '1.2.3', '1e9', '999999999999999'].map(numberText)).toEqual([null, null, null, null, null, null]);
  expect(typed('1,200')).toBe(1200);
});

it('prints munn to three places, so it agrees with the charge', () => {
  expect(munnExact(35)).toBe('0.875');
  expect(munnExact(400)).toBe('10');
});
