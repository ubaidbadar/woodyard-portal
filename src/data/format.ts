import { addDays, format, isValid, parseISO } from 'date-fns';
import { KG_PER_MUNN } from './model';

/** The Android app's Fmt: "Rs 184,500", "120.55 munn", "19 Dec". */
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const MINUS = '\u2212';

export const int = (value: number) => whole.format(Math.abs(value) < 0.5 ? 0 : value);
export const num = (value: number) => decimal.format(Math.abs(value) < 0.005 ? 0 : value);
export const rs = (value: number) => 'Rs ' + int(Math.abs(value));
export const rsMinus = (value: number) => (value < 0 ? MINUS : '') + rs(value);
export const signedRs = (value: number) => (value >= 0 ? '+' : MINUS) + rs(value);
export const munn = (kg: number) => num(kg / KG_PER_MUNN);
export const signedMunn = (kg: number) => (kg >= 0 ? '+' : MINUS) + munn(Math.abs(kg));
/** "1 workshop", "3 workshops": the word that goes with the number. */
export const plural = (count: number, one: string, many = one + 's') => (count === 1 ? one : many);
/** 0300 1234567 as WhatsApp wants it. */
export const waNumber = (phone: string) => { const digits = phone.replace(/\D/g, ''); return digits.startsWith('0') ? '92' + digits.slice(1) : digits; };
export const initials = (name: string) =>
  name.split(/[ -]/).filter(Boolean).slice(0, 2).map((word) => [...word][0]?.toUpperCase()).join('');

export const toDay = (date: Date) => format(date, 'yyyy-MM-dd');
export const today = () => toDay(new Date());
export const shiftDay = (day: string, by: number) => toDay(addDays(parseISO(day), by));
export const isDay = (day: string) => /^\d{4}-\d\d-\d\d$/.test(day) && isValid(parseISO(day));
export const dayMonth = (day: string) => format(parseISO(day), 'd MMM');
export const fullDay = (day: string) => format(parseISO(day), 'd MMM yyyy');
export const dayTitle = (day: string) => format(parseISO(day), 'EEEE, d MMM yyyy');
export const timeNow = () => format(new Date(), 'h:mm a');
export function stamp(date: Date) {
  const day = toDay(date);
  const name = day === today() ? 'today' : day === shiftDay(today(), -1) ? 'yesterday' : fullDay(day) + ',';
  return `${name} ${format(date, 'h:mm a')}`;
}

/** Reads what a person types in a number box: "1,200" is 1200, anything unreadable is 0. */
export const typed = (text: string) => { const value = Number(text.replace(/[,\s]/g, '')); return Number.isFinite(value) ? value : 0; };
/** Whole rupees from a money box. */
export const rupees = (text: string) => Math.trunc(typed(text));
export const safeFileName = (name: string) => name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'WoodYard';

/** "20" → "Rs 20 per munn", the way a rate is stored. Null when nothing is typed. */
export const rateText = (typed: string) => { const amount = rupees(typed); return amount ? `${rs(amount)} per munn` : null; };

/** "4:05 PM" as minutes of the day, to sort by. */
export function minutes(time: string) {
  const [, hour = '0', minute = '0', half] = /(\d+):(\d+)\s*([AP]M)?/i.exec(time) ?? [];
  return (Number(hour) % 12 + (half?.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(minute);
}
