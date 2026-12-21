import { Warehouse, ChevronRight } from 'lucide-react';
import { Card } from '../../ui';
import type { BusinessChoice } from './types';

export default function BusinessPicker({ businesses, onOpen }: {
  businesses: BusinessChoice[]; onOpen: (business: BusinessChoice) => void;
}) {
  return businesses.length === 0 ? <Card>Create your first business in the WoodYard mobile app, then open it here.</Card> :
        <Card padding="none" className="divide-y divide-line overflow-hidden">
          {businesses.map(business => <button key={business.id} onClick={() => onOpen(business)} className="record-row group">
            <span className="icon-tile"><Warehouse aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-ink">{business.name || 'Business'}</span>
              <span className="block text-sm text-muted">{business.detail || business.role}</span>
            </span>
            <ChevronRight aria-hidden="true" className="text-muted transition-transform motion-safe:group-hover:translate-x-1" />
          </button>)}
        </Card>;
}
