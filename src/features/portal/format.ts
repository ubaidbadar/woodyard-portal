const number = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 });
export const formatNumber = (value: number | undefined) => number.format(value ?? 0);
export const money = (value: number | undefined) => `Rs ${formatNumber(value)}`;
export const kg = (value: number | undefined) => `${formatNumber(value)} kg`;
export const advanceLeft = (person: { advanceGiven?: number; advanceUsed?: number }) => (person.advanceGiven ?? 0) - (person.advanceUsed ?? 0);
