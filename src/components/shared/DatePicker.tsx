import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Calendar from './Calendar';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';

interface DatePickerProps {
  selected?: string; // ISO string
  onChange?: (date: string) => void;
}

export default function DatePicker({ selected, onChange }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });

  const selectedDate = selected ? new Date(selected) : undefined;

  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setCoords({
        left: rect.left,
        top: rect.top - 8,
        width: rect.width
      });
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    // Add scroll listener to close or update position on scroll
    const handleScroll = () => setIsOpen(false);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, []);

  const handleSelect = (date: Date) => {
    onChange?.(date.toISOString());
    setIsOpen(false);
  };

  return (
    <div className="w-full">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-cream border border-border rounded-lg text-sm text-ink hover:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold transition-all"
      >
        <span className={selectedDate ? 'font-medium' : 'text-muted'}>
          {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
        </span>
        <CalendarIcon size={16} className="text-muted" />
      </button>

      {isOpen && createPortal(
        <div
          ref={dropdownRef}
          className="fixed z-[100] animate-in fade-in zoom-in-95 duration-200"
          style={{
            left: coords.left,
            top: coords.top,
            transform: 'translateY(-100%)' // Render above the button
          }}
        >
          <Calendar selected={selectedDate} onSelect={handleSelect} />
        </div>,
        document.body
      )}
    </div>
  );
}
