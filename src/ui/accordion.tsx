import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItemProps {
  id: string;
  title: string | ReactNode;
  content: ReactNode;
}

export interface AccordionProps {
  items: AccordionItemProps[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}

export default function Accordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className = '',
}: AccordionProps) {
  const [openIds, setOpenIds] = useState(() => new Set(defaultOpenIds));

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(allowMultiple ? prev : []);
      if (prev.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div
      className={`w-full border border-border rounded-control bg-surface divide-y divide-border overflow-hidden ${className}`}
    >
      {items.map((item) => (
        <AccordionItem key={item.id} {...item} isOpen={openIds.has(item.id)} onToggle={() => toggle(item.id)} />
      ))}
    </div>
  );
}

interface AccordionItemViewProps extends AccordionItemProps {
  isOpen: boolean;
  onToggle: () => void;
}

function AccordionItem({ id, title, content, isOpen, onToggle }: AccordionItemViewProps) {
  const headerId = `accordion-header-${id}`;
  const panelId = `accordion-panel-${id}`;

  return (
    <div className="w-full">
      <button
        type="button"
        id={headerId}
        onClick={onToggle}
        className="flex w-full items-center justify-between px-5 py-4 text-left focus:outline-none focus:bg-canvas/30 hover:bg-canvas/30 transition-colors cursor-pointer"
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <span className="font-medium text-ink">{title}</span>
        <ChevronDown
          className={`text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          size={20}
          aria-hidden="true"
        />
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={headerId}
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-5 pb-4 pt-1 text-body text-sm">{content}</div>
      </div>
    </div>
  );
}
