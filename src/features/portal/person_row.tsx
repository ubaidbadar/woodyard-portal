import { ChevronRight } from 'lucide-react';
import { Avatar } from '../../ui';
import { advanceLeft, money } from './format';
import type { Person } from './types';

export default function PersonRow({ person, workshops, onOpen }: {
  person: Person & { id: string }; workshops: boolean; onOpen: (id: string) => void;
}) {
  const name = person.name || 'Unnamed';
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('');
  return <button className="record-row" onClick={() => onOpen(person.id)}>
    <span aria-hidden="true"><Avatar initials={initials} /></span>
    <span className="min-w-0 flex-1">
      <span className="font-bold text-ink">{name}</span>
      <span className="row-detail">{[person.city, workshops ? person.rate : person.type].filter(Boolean).join(' · ')}</span>
    </span>
    <span className="max-w-[42%] text-end">
      <span className="amount text-ink">{money(workshops ? advanceLeft(person) : person.balance)}</span>
      <span className="row-detail">{workshops ? 'Advance left' : 'Balance'}</span>
    </span>
    <ChevronRight aria-hidden="true" className="hidden text-muted sm:block" />
  </button>;
}
