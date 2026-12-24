import { describe, expect, it } from 'vitest';
import { blankPerson, type Person, type PersonType } from '../../data/model';
import { balanceAfter, dueLine, suggested } from './payment';

const person = (type: PersonType, more: Partial<Person> = {}): Person => ({ ...blankPerson, id: type, type, ...more });

describe('a payment', () => {
  const buyer = person('Buyer', { balance: 100 });
  const labourer = person('Labourer', { balance: 40 });
  const workshop = person('Workshop', { balance: 500, advanceGiven: 500 });

  it('says what is left after it', () => {
    expect(balanceAfter(buyer, 'In', 60)).toEqual({ words: 'Will still owe you', amount: 40 });
    expect(balanceAfter(buyer, 'In', 130)).toEqual({ words: 'You will owe', amount: 30 });
    expect(balanceAfter(labourer, 'Out', 40)).toEqual({ words: 'After this', amount: 0 });
    expect(balanceAfter(workshop, 'Advance', 100)).toEqual({ words: 'Advance after this', amount: 600 });
  });

  it('suggests the people with the most due, and only workshops and labourers for an advance', () => {
    const all = [person('Other'), labourer, buyer, workshop];
    expect(suggested(all, 'In')[0]).toBe(buyer);
    expect(suggested(all, 'Out')[0]).toBe(labourer);
    expect(suggested(all, 'Advance')).toEqual([workshop, labourer]);
    expect(dueLine(workshop, 'Out')).toEqual({ words: 'Advance left', amount: 500, tone: 'accent' });
  });
});
