import { dayMonth, dayTitle, shiftDay } from './format';
import { sum, type Entry } from './model';

/** The first and last day of a month; `back` is how many months ago. */
export function monthRange(back: number, todayIs: string): [string, string] {
  const [year, month] = todayIs.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(year, month - 1 - back, 1)).toISOString().slice(0, 10);
  const next = new Date(Date.UTC(year, month - back, 1)).toISOString().slice(0, 10);
  return [first, back === 0 ? todayIs : shiftDay(next, -1)];
}

/** What really came (above zero) or went, in cash or through a bank. A sale is not money until the buyer pays, and a bill not until it is paid. */
export const moneyOf = (e: Entry) => (['MoneyIn', 'MoneyOut', 'Advance', 'Wages'].includes(e.kind) ? e.amount : e.cash);
export const moneyIn = (list: Entry[]) => sum(list, (e) => Math.max(0, moneyOf(e)));
export const moneyOut = (list: Entry[]) => sum(list, (e) => Math.max(0, -moneyOf(e)));

export const rangeTitle = (from: string, to: string) => (from === to ? dayTitle(from) : `${dayMonth(from)} to ${dayMonth(to)} ${to.slice(0, 4)}`);
