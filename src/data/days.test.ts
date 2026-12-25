import { expect, it } from 'vitest';
import { between, daysLabel, monthOf, usualDays } from './days';

const now = '2026-03-11';
const label = (a: string, b: string) => daysLabel(between(a, b), now, (text) => text);

it('says the chosen days in a few words', () => {
  expect(label('2026-03-01', now)).toBe('March');
  expect(label('2026-02-01', '2026-02-28')).toBe('February');
  expect(label('2025-12-01', '2025-12-31')).toBe('December 2025');
  expect(label(now, now)).toBe('Today');
  expect(label('2026-03-06', '2026-03-02')).toBe('2 to 6 Mar');
  expect(label('2026-02-28', '2026-03-05')).toBe('28 Feb to 5 Mar');
  expect(label('2025-12-28', '2026-01-02')).toBe('28 Dec 2025 to 2 Jan');
  expect(daysLabel(usualDays(now).All, now, (text) => text)).toBe('All dates');
});

it('knows the usual days', () => {
  expect(usualDays(now).Week).toEqual({ from: '2026-03-09', to: now });
  expect(usualDays(now)['Last month']).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  expect(monthOf('2025-12-19', now)).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  expect(monthOf('2026-03-02', now)).toEqual({ from: '2026-03-01', to: now });
});
