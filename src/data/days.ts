import { format, parseISO, startOfISOWeek } from 'date-fns';
import { dayMonth, fullDay, toDay } from './format';
import { monthRange } from './reports';

/** The days a list or a report is about, both ends included, as yyyy-MM-dd. */
export interface Days { from: string; to: string }
/** Before any record there is: from here on is "all". */
const FIRST = '2000-01-01';

export const between = (a: string, b: string): Days => (a <= b ? { from: a, to: b } : { from: b, to: a });
export const isAll = (days: Days) => days.from === FIRST;
export const inDays = (day: string, { from, to }: Days) => day >= from && day <= to;
export const sameDays = (a: Days, b: Days) => a.from === b.from && a.to === b.to;

/** The days most often asked for. A week starts on Monday. */
export function usualDays(now: string) {
  const month = (back: number) => { const [from, to] = monthRange(back, now); return { from, to }; };
  return {
    Today: { from: now, to: now },
    Week: { from: toDay(startOfISOWeek(parseISO(now))), to: now },
    Month: month(0),
    'Last month': month(1),
    All: { from: FIRST, to: now },
  } satisfies Record<string, Days>;
}
export type Usual = keyof ReturnType<typeof usualDays>;

/** All of the month `day` is in, up to today. */
export function monthOf(day: string, now: string): Days {
  const back = (Number(now.slice(0, 4)) - Number(day.slice(0, 4))) * 12 + Number(now.slice(5, 7)) - Number(day.slice(5, 7));
  const [from, to] = monthRange(Math.max(0, back), now);
  return { from, to };
}

/** "December", "15 Dec", "15 to 20 Dec". */
export function daysLabel(days: Days, now: string, t: (text: string) => string) {
  const { from, to } = days;
  const thisYear = to.slice(0, 4) === now.slice(0, 4);
  const end = thisYear ? dayMonth(to) : fullDay(to);
  if (isAll(days)) return t('All dates');
  if (from === to) return from === now ? t('Today') : end;
  if (sameDays(days, monthOf(from, now))) return t(format(parseISO(from), 'MMMM')) + (thisYear ? '' : ` ${to.slice(0, 4)}`);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? Number(from.slice(8)) : from.slice(0, 4) === to.slice(0, 4) ? dayMonth(from) : fullDay(from)} ${t('to')} ${end}`;
}
