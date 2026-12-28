import { expect, it } from 'vitest';
import app from './urdu.json';
import web from './urdu_web.json';
import { urduLine } from './urdu_line';

const line = (text: string) => urduLine(text, { ...app, ...web });

it.each([
  ['Stock in · 150 munn', 'مال آمد · 150 من'],
  ['Payment taken · cash', 'رقم وصول · نقد'],
  ['Wages paid · Bashir', 'مزدوری دی · Bashir'],
  ['28 Dec · 3 labourers', '28 دسمبر · 3 مزدور'],
  ['LES-4521 · 300 munn to 2 buyers · on road', '\u200fLES-4521 · 2 خریداروں کو 300 من · راستے میں'],
  ['3:09 PM · Depot · 2 workshops', '\u200f3:09 PM · Depot · 2 آرے'],
  ['\u2068Ali\u2069 کو ادائیگی', '\u200f\u2068Ali\u2069 کو ادائیگی'],
  ['100 munn 15 kg', '100 من 15 کلو'],
  ['Monday, 28 Dec 2026', 'پیر، 28 دسمبر 2026'],
  ['15 Dec to 20 Dec 2026', '15 دسمبر تا 20 دسمبر 2026'],
  ['December 2026', 'دسمبر 2026'],
  ['Correction: sawdust dried', 'درستی: سوکھ گیا'],
  ['30% of Rs 5,000', '\u200f\u2066Rs 5,000\u2069 کا 30%'],
  ['0300 1234567', '\u20660300 1234567\u2069'],
])('%s', (english, urdu) => expect(line(english)).toBe(urdu));

it.each(['Ali Workshop', '5 Star Bricks', '12 Ravi Road, Lahore', 'LES-4521', 'Bashir, Bilal', 'Mar 3 Traders', ''])('leaves the name %s as it is', (name) => expect(line(name)).toBe(name));
