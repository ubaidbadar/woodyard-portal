import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Calendar from './Calendar';
import { Calendar as CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';

export interface DatePickerProps {
  selected?: string; // ISO string
  onChange?: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export default function DatePicker({
  selected,
  onChange,
  placeholder = 'Pick a date',
  disabled = false,
  className = '',
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const selectedDate = selected ? new Date(selected) : undefined;
  const isValidDate = selectedDate instanceof Date && !isNaN(selectedDate.getTime());

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();

    // If trigger button has scrolled completely off screen, dismiss the popover
    if (triggerRect.bottom < 0 || triggerRect.top > window.innerHeight) {
      setIsOpen(false);
      return;
    }

    const dropdownEl = dropdownRef.current;
    const dropdownHeight = dropdownEl?.offsetHeight ?? 340;
    const dropdownWidth = dropdownEl?.offsetWidth ?? 280;

    const spaceBelow = window.innerHeight - triggerRect.bottom;
    const spaceAbove = triggerRect.top;

    let top = 0;
    // Prefer below if sufficient space or more room than above
    if (spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove) {
      top = triggerRect.bottom + 8;
    } else {
      top = triggerRect.top - dropdownHeight - 8;
    }

    let left = triggerRect.left;
    if (left + dropdownWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - dropdownWidth - 16);
    }
    if (left < 16) {
      left = 16;
    }

    setCoords({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    // Smoothly update position on scroll and resize so the calendar stays anchored
    const handleScrollOrResize = () => {
      updatePosition();
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  const handleSelect = useCallback(
    (date: Date) => {
      onChange?.(date.toISOString());
      setIsOpen(false);
    },
    [onChange],
  );

  return (
    <div className={`w-full ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2.5 bg-cream border border-border rounded-lg text-sm text-ink hover:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className={isValidDate ? 'font-medium' : 'text-muted'}>
          {isValidDate ? format(selectedDate, 'PPP') : placeholder}
        </span>
        <CalendarIcon size={16} className="text-muted" aria-hidden="true" />
      </button>

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed z-[100] animate-in fade-in zoom-in-95 duration-150"
            style={{
              left: coords.left,
              top: coords.top,
            }}
          >
            <Calendar selected={isValidDate ? selectedDate : undefined} onSelect={handleSelect} />
          </div>,
          document.body,
        )}
    </div>
  );
}
