import { useState, useCallback, type ReactNode } from 'react';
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
  const [openItems, setOpenItems] = useState<Set<string>>(
    () => new Set(defaultOpenIds),
  );

  const toggleItem = useCallback(
    (id: string) => {
      setOpenItems((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          if (!allowMultiple) {
            next.clear();
          }
          next.add(id);
        }
        return next;
      });
    },
    [allowMultiple],
  );

  return (
    <div
      className={`w-full border border-border rounded-xl bg-card divide-y divide-border overflow-hidden ${className}`}
    >
      {items.map((item) => {
        const isOpen = openItems.has(item.id);
        const headerId = `accordion-header-${item.id}`;
        const panelId = `accordion-panel-${item.id}`;

        return (
          <div key={item.id} className="w-full">
            <button
              type="button"
              id={headerId}
              onClick={() => toggleItem(item.id)}
              className="flex w-full items-center justify-between px-5 py-4 text-left focus:outline-none focus:bg-cream/30 hover:bg-cream/30 transition-colors cursor-pointer"
              aria-expanded={isOpen}
              aria-controls={panelId}
            >
              <span className="font-medium text-ink">{item.title}</span>
              <ChevronDown
                className={`text-muted transition-transform duration-200 ${
                  isOpen ? 'rotate-180' : ''
                }`}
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
              <div className="px-5 pb-4 pt-1 text-text text-sm">
                {item.content}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
