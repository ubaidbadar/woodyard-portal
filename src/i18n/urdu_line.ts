/*
 * Lines that are put together, such as "Stock in · 150 munn", "28 Dec · 3 labourers" or "Monday, 28 Dec 2026", are in no
 * list of words. This reads them part by part; a part it does not know, such as a name, stays as it is.
 * The Android app has the same rules (UrduLine.kt).
 */

/** Words that only stand in such a line, or mean something else there. */
const days: Record<string, string> = { Mon: 'پیر', Tue: 'منگل', Wed: 'بدھ', Thu: 'جمعرات', Fri: 'جمعہ', Sat: 'ہفتہ', Sun: 'اتوار' };
const own: Record<string, string> = {
  ...days, Correction: 'درستی',
  'Payment taken': 'رقم وصول', 'Payment given': 'رقم دی', 'Advance given': 'پیشگی دی', 'stock in': 'مال آمد', bank: 'بینک',
  'on road': 'راستے میں', delivered: 'پہنچ گیا', 'pay later': 'بعد میں ادا', 'paid in cash': 'نقد ادا', 'part paid in cash': 'کچھ نقد ادا', 'to be paid': 'ادا ہونا باقی',
  'cut from advance': 'پیشگی سے کاٹا', 'after weighing': 'تولنے کے بعد', 'before the app': 'ایپ سے پہلے',
  labourer: 'مزدور', labourers: 'مزدور', buyer: 'خریدار', buyers: 'خریدار', 'cash purchase': 'نقد خریداری', 'cash purchases': 'نقد خریداری',
};
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const shapes: [RegExp, (found: string[], word: (text: string) => string) => string][] = [
  // "28 Dec", "28 Dec 2026", "Monday, 28 Dec"
  [/^(?:([A-Z][a-z]{2})[a-z]*,? )?(\d{1,2}) ([A-Z][a-z]{2})(?: (\d{4}))?$/, ([, day, date, month, year], word) => {
    const name = months.find((long) => long.startsWith(month!));
    return name ? `${day ? `${days[day] ?? day}، ` : ''}${date} ${word(name)}${year ? ` ${year}` : ''}` : '';
  }],
  // "15 Dec to 20 Dec 2026"
  [/^(\d{1,2} [A-Z][a-z]{2}) to (\d{1,2} [A-Z][a-z]{2}(?: \d{4})?)$/, ([, from, to], word) => `${say(from!, word)} ${word('to')} ${say(to!, word)}`],
  // "December 2026"
  [/^([A-Z][a-z]+) (\d{4})$/, ([, month, year], word) => (months.includes(month!) ? `${word(month!)} ${year}` : '')],
  // "100 munn 15 kg"
  [/^([\d,.]+) munn ([\d,.]+) kg$/, ([, munn, kg], word) => `${munn} ${word('munn')} ${kg} ${word('kg')}`],
  // "300 munn to 2 buyers"
  [/^([\d,.]+) munn to (\d+) buyers?$/, ([, munn, count], word) => `${count} خریداروں کو ${munn} ${word('munn')}`],
  [/^([\d,.]+) munn came back$/, ([, munn], word) => `${munn} ${word('munn')} واپس آیا`],
  // "150 munn", "2 workshops": only words that are known, so "5 Star" stays a name.
  [/^([+\u2212]?[\d,.]+) ([a-z][a-z -]*)$/, ([, count, what], word) => (word(what!) === what ? '' : `${count} ${word(what!)}`)],
  [/^([\d.]+)% of (Rs [\d,]+)$/, ([, part, of]) => `\u2066${of}\u2069 کا ${part}%`],
  [/^truck (.+)$/, ([, number], word) => `${word('truck')} ${number}`],
  [/^Correction: sawdust ([a-z]+)$/, ([, why], word) => `${word('Correction')}: ${word(why![0]!.toUpperCase() + why!.slice(1))}`],
  // A phone number keeps its order: "0300 1234567".
  [/^\+?\d[\d -]{6,}$/, ([number]) => `\u2066${number}\u2069`],
];

/** A line with both languages is read from the right, also when it begins with "3:09 PM" or an English name. */
const fromRight = (line: string) => (/^[^\u0600-\u06ff]*[A-Za-z][^]*[\u0600-\u06ff]/.test(line) && !line.startsWith('\u200f') ? `\u200f${line}` : line);

export const urduLine = (text: string, words: Record<string, string>) => fromRight(partByPart(text, words));

function partByPart(text: string, words: Record<string, string>): string {
  if (text.includes(' · ')) return text.split(' · ').map((part) => own[part] ?? words[part] ?? partByPart(part, words)).join(' · ');
  return own[text] ?? say(text, (one) => own[one] ?? words[one] ?? one);
}

function say(text: string, word: (text: string) => string): string {
  for (const [shape, write] of shapes) {
    const found = shape.exec(text);
    if (found) return write([...found], word) || text;
  }
  return text;
}
