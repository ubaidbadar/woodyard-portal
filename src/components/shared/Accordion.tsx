import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItemProps {
  title: string | ReactNode;
  content: ReactNode;
  id: string;
}

export interface AccordionProps {
  items: AccordionItemProps[];
  allowMultiple?: boolean;
}

export default function Accordion({ items, allowMultiple = false }: AccordionProps) {
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());

  const toggleItem = (id: string) => {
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
  };

  return (
    <div className="w-full border border-border rounded-xl bg-card divide-y divide-border overflow-hidden">
      {items.map((item) => {
        const isOpen = openItems.has(item.id);
        return (
          <div key={item.id} className="w-full">
            <button
              onClick={() => toggleItem(item.id)}
              className="flex w-full items-center justify-between px-5 py-4 text-left focus:outline-none focus:bg-cream/30 hover:bg-cream/30 transition-colors"
              aria-expanded={isOpen}
            >
              <span className="font-medium text-ink">{item.title}</span>
              <ChevronDown
                className={`text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                size={20}
              />
            </button>
            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}
              aria-hidden={!isOpen}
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
