// Who is likely for a payment, what stands between us now, and what will after it. The same rules as the phone app's PaymentScreen.kt.
import { advanceLeft, owedByMe, weOweMore, type Person } from '../../data/model';

/** The three tabs. A plain payment never turns into an advance by itself. */
export type PayKind = 'In' | 'Out' | 'Advance';
/** How many people wait on the page; everyone else is behind "+". */
const SUGGESTED = 3;
const takesAdvance = (p: Person) => p.type === 'Workshop' || p.type === 'Labourer';

/** What they owe us, never below nothing. */
export const owesMe = (p: Person) => Math.max(0, weOweMore(p, 1) < 0 ? p.balance : -p.balance);
/** What "All" fills in: all they owe for money in, all we owe them for money out. */
export const allDue = (p: Person, kind: PayKind) => (kind === 'In' ? owesMe(p) : kind === 'Out' ? owedByMe(p) : 0);

/** People with the most due first; for an advance the workshops and labourers who usually get one. */
export function likelyFirst(people: Person[], kind: PayKind): Person[] {
  // A workshop's advance is money it holds, not a bill waiting to be paid.
  const waiting = (p: Person) => (p.type === 'Workshop' ? 0 : owesMe(p));
  const buyer = (p: Person) => Number(p.type === 'Buyer');
  return [...people].sort((a, b) => (kind === 'In' ? waiting(b) - waiting(a) || buyer(b) - buyer(a)
    : kind === 'Out' ? owedByMe(b) - owedByMe(a)
      : Number(takesAdvance(b)) - Number(takesAdvance(a)) || b.advanceGiven - a.advanceGiven));
}
export const suggested = (people: Person[], kind: PayKind) =>
  likelyFirst(kind === 'Advance' ? people.filter(takesAdvance) : people, kind).slice(0, SUGGESTED);

/** "Advance left Rs 5,000" under a name: the words, the amount and the colour. */
export function dueLine(p: Person, kind: PayKind): { words: string; amount?: number; tone: 'good' | 'bad' | 'accent' | 'muted' } {
  const advance = kind === 'Advance' || p.type === 'Workshop' ? advanceLeft(p) : 0;
  if (advance > 0) return { words: 'Advance left', amount: advance, tone: 'accent' };
  if (owedByMe(p) > 0) return { words: 'You owe', amount: owedByMe(p), tone: 'bad' };
  if (owesMe(p) > 0 && p.type !== 'Workshop') return { words: 'Owes you', amount: owesMe(p), tone: 'good' };
  return { words: kind === 'Advance' ? 'No advance' : 'Nothing due', tone: 'muted' };
}

/** What is left between us after this payment; 0 is nothing due. */
export function balanceAfter(p: Person, kind: PayKind, amount: number): { words: string; amount: number } {
  if (kind === 'Advance') {
    const left = advanceLeft(p) + amount;
    return left < 0 ? { words: 'You will owe', amount: -left } : { words: 'Advance after this', amount: left };
  }
  const next = { ...p, balance: p.balance + (kind === 'In' ? weOweMore(p, amount) : -weOweMore(p, amount)) };
  if (owedByMe(next) > 0) return { words: 'You will owe', amount: owedByMe(next) };
  if (p.type === 'Workshop' && next.balance > 0) return { words: 'Advance after this', amount: next.balance };
  if (owesMe(next) > 0) return { words: owesMe(p) > 0 ? 'Will still owe you' : 'Will owe you', amount: owesMe(next) };
  return { words: 'After this', amount: 0 };
}
