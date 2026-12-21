const number = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 });
export const formatNumber = (value: number | undefined) => number.format(value ?? 0);
export const money = (value: number | undefined) => `Rs ${formatNumber(value)}`;
export const kg = (value: number | undefined) => `${formatNumber(value)} kg`;
export const advanceLeft = (person: { advanceGiven?: number; advanceUsed?: number }) => (person.advanceGiven ?? 0) - (person.advanceUsed ?? 0);
export const munn = (weight: number | undefined, kgPerMunn: number) =>
  `${formatNumber((weight ?? 0) / kgPerMunn)} munn`;
export const countLabel = (count: number, noun: string) => `${formatNumber(count)} ${noun}${count === 1 ? '' : 's'}`;
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export function dayLabel(day?: string) {
  if (!day) return '';
  const value = new Date(day + 'T00:00:00');
  return Number.isNaN(value.getTime()) ? day : date.format(value);
}
