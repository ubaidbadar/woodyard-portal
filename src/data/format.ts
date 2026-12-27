import { addDays, format, isValid, parseISO } from 'date-fns';
import { KG_PER_MUNN, type Truck } from './model';

/** The Android app's Fmt: "Rs 184,500", "120.55 munn", "19 Dec". */
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const MINUS = '\u2212';

export const int = (value: number) => whole.format(Math.abs(value) < 0.5 ? 0 : value);
/** 219.1725 as it reads, not the 219.17249999 a computer keeps after adding up. */
const asTyped = (value: number) => Number(value.toFixed(8));
export const num = (value: number) => decimal.format(asTyped(Math.abs(value) < 0.005 ? 0 : value));
const full = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 });
/** A saved weight as the text of its box. Nothing is rounded off, so a box that nobody touches gives the same weight back. */
export const boxText = (value: number) => (value > 0.0005 ? full.format(asTyped(value)) : '');
export const rs = (value: number) => 'Rs ' + int(Math.abs(value));
export const rsMinus = (value: number) => (value < 0 ? MINUS : '') + rs(value);
export const signedRs = (value: number) => (value >= 0 ? '+' : MINUS) + rs(value);
export const munn = (kg: number) => num(kg / KG_PER_MUNN);
const exact = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
/** Munn for a printed record, to three places, so 35 kg reads 0.875 and agrees with its charge. */
export const munnExact = (kg: number) => exact.format(asTyped(Math.abs(kg / KG_PER_MUNN) < 0.0005 ? 0 : kg / KG_PER_MUNN));
export const signedMunn = (kg: number) => (kg >= 0 ? '+' : MINUS) + munn(Math.abs(kg));
/** "344 munn 23 kg", as the phone app says a truck's weight. Under one munn it is "0.75 munn". `t` puts the units in the language of the page. */
export function munnAndKg(kg: number, t: (words: string) => string) {
  const whole = Math.floor(kg / KG_PER_MUNN + 1e-9);
  const rest = kg - whole * KG_PER_MUNN;
  return whole < 1 || rest < 0.005 ? `${munn(kg)} ${t('munn')}` : `${int(whole)} ${t('munn')} ${num(rest)} ${t('kg')}`;
}
/** "105 kg less", "60 kg more" or "Same weight": what the factory weighed beside what was sent. */
export const weightChange = (kg: number, t: (words: string) => string) => (Math.abs(kg) < 0.005 ? t('Same weight') : `${num(Math.abs(kg))} ${t('kg')} ${t(kg < 0 ? 'less' : 'more')}`);
/** "1 workshop", "3 workshops": the word that goes with the number. */
export const plural = (count: number, one: string, many = one + 's') => (count === 1 ? one : many);
/** 0300 1234567 as WhatsApp wants it. */
export const waNumber = (phone: string) => { const digits = phone.replace(/\D/g, ''); return digits.startsWith('0') ? '92' + digits.slice(1) : digits; };
/** The number to send someone's PDF to: none when it is missing, too short, or "Same number on WhatsApp" is off. */
export const whatsappOf = (p: { phone: string; whatsapp: boolean }) => { const number = waNumber(p.phone); return p.whatsapp && number.length >= 11 ? number : null; };
export const initials = (name: string) =>
  name.split(/[ -]/).filter(Boolean).slice(0, 2).map((word) => [...word][0]?.toUpperCase()).join('');

export const toDay = (date: Date) => format(date, 'yyyy-MM-dd');
export const today = () => toDay(new Date());
export const shiftDay = (day: string, by: number) => toDay(addDays(parseISO(day), by));
export const isDay = (day: string) => /^\d{4}-\d\d-\d\d$/.test(day) && isValid(parseISO(day));
export const dayMonth = (day: string) => format(parseISO(day), 'd MMM');
/** The number of a truck, or its day when nobody typed one. `word` is "Truck" in the language of the page. */
export const truckName = (t: Pick<Truck, 'number' | 'day'>, word: string) => t.number || `${word} · ${dayMonth(t.day)}`;
export const fullDay = (day: string) => format(parseISO(day), 'd MMM yyyy');
export const dayTitle = (day: string) => format(parseISO(day), 'EEEE, d MMM yyyy');
export const timeNow = () => format(new Date(), 'h:mm a');
export function stamp(date: Date) {
  const day = toDay(date);
  const name = day === today() ? 'today' : day === shiftDay(today(), -1) ? 'yesterday' : fullDay(day) + ',';
  return `${name} ${format(date, 'h:mm a')}`;
}

/** What a number box takes: digits with commas and one dot, also Urdu digits and a pasted "Rs". Null for anything else, such as a minus or letters. */
export function numberText(text: string): string | null {
  const plain = text.replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0)).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/\u066b/g, '.').replace(/[\u066c\u060c]/g, ',').replace(/^\s*rs\.?/i, '').replace(/\s/g, '');
  return /^[\d,]{0,14}(\.\d{0,6})?$/.test(plain) ? plain : null;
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
