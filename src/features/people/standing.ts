import { rs } from '../../data/format';
import { advanceLeft, owedByMe, wagesDue, type Person } from '../../data/model';
import type { Tone } from '../shared/parts';
import type { Workspace } from '../workspace/workspace';

/** What matters most about someone, in one number: their debt, their advance, or what you owe. No number when nothing is left. */
export function standingOf(p: Person, can: Workspace['can']): { value?: string; label: string; tone?: Tone } | null {
  if (!can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance')) return null;
  const owe = owedByMe(p);
  if (owe > 0) return { value: rs(owe), label: 'You owe', tone: 'bad' };
  if (p.type === 'Partner' && p.waiting > 0) return { value: rs(p.waiting), label: 'Waiting for buyer' };
  if (p.type === 'Buyer') return p.balance > 0 ? { value: rs(p.balance), label: 'Owes you', tone: 'good' } : { label: 'Settled' };
  if (advanceLeft(p) > 0) return { value: rs(advanceLeft(p)), label: 'Advance left', tone: 'text-accent' };
  if (p.type === 'Labourer' && wagesDue(p) > 0) return { value: rs(wagesDue(p)), label: 'Wages due', tone: 'bad' };
  return p.balance < 0 ? { value: rs(p.balance), label: 'Owes you', tone: 'good' } : { label: 'Settled' };
}
