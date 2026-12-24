import { useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import Calendar, { type CalendarProps } from './calendar';
import { useAnchoredPosition, type Placement } from '../hooks/useAnchoredPosition';
import { useDismiss } from '../hooks/useDismiss';
import { getTabWrapTarget } from '../utils/focus';
import { formInputBaseClasses } from '../utils/styles';
import { FieldShell, useFieldControl } from './field';

const GAP = 8;
const VIEWPORT_MARGIN = 16;

export interface DatePickerProps {
  selected?: string; // ISO string
  onChange?: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** See `Calendar`: past days cannot be picked unless this is false. */
  disablePast?: boolean;
  /** Days after this one cannot be picked. */
  max?: Date;
  /** See `Calendar`. */
  shortcuts?: CalendarProps['shortcuts'];
  /** `text` is just the date and a small arrow, for a page's top line; `label` is then only read aloud. */
  variant?: 'field' | 'text';
  label?: string;
  error?: string;
  className?: string;
}

export default function DatePicker({
  selected,
  onChange,
  placeholder = 'Pick a date',
  disabled = false,
  disablePast = true,
  max,
  shortcuts,
  variant = 'field',
  label,
  error,
  className = '',
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { errorId, controlProps } = useFieldControl(undefined, error);
  const selectedDate = selected ? new Date(selected) : undefined;
  const validDate = selectedDate && !isNaN(selectedDate.getTime()) ? selectedDate : undefined;

  const placePopover: Placement = (trigger, popover) => {
    // Once the trigger has scrolled out of view the popover has nothing to anchor to.
    if (trigger.bottom < 0 || trigger.top > window.innerHeight) {
      setIsOpen(false);
      return null;
    }

    const spaceBelow = window.innerHeight - trigger.bottom;
    const fitsBelow = spaceBelow >= popover.height || spaceBelow >= trigger.top;
    const maxLeft = window.innerWidth - popover.width - VIEWPORT_MARGIN;

    return {
      top: fitsBelow ? trigger.bottom + GAP : trigger.top - popover.height - GAP,
      left: Math.max(VIEWPORT_MARGIN, Math.min(trigger.left, maxLeft)),
    };
  };

  const { anchorRef, floatingRef, floatingStyle } = useAnchoredPosition<HTMLButtonElement>(isOpen, placePopover);

  useDismiss(isOpen, [anchorRef, floatingRef], (reason) => {
    setIsOpen(false);
    if (reason === 'escape') anchorRef.current?.focus();
  });

  const handleSelect = (date: Date) => {
    onChange?.(date.toISOString());
    setIsOpen(false);
    anchorRef.current?.focus();
  };

  // The popover is portaled to the end of <body>, so tabbing out of it returns to the trigger.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!getTabWrapTarget(event)) return;
    event.preventDefault();
    setIsOpen(false);
    anchorRef.current?.focus();
  };

  const bare = variant === 'text';
  // A page's top line has little room, so this year goes without saying there.
  const pattern = bare && validDate?.getFullYear() === new Date().getFullYear() ? 'd MMM' : 'd MMM yyyy';
  const shown = validDate ? <bdi>{format(validDate, pattern)}</bdi> : placeholder;

  return (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={bare ? undefined : label} error={error}>
      <button
        ref={anchorRef}
        {...controlProps}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={bare && label ? `${label}: ${validDate ? format(validDate, 'd MMM yyyy') : placeholder}` : undefined}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`${bare ? 'inline-flex min-h-11 cursor-pointer items-center gap-1 font-semibold whitespace-nowrap text-ink' : `${formInputBaseClasses} flex h-12 cursor-pointer items-center justify-between gap-2 text-start`} ${className}`}
      >
        <span className={validDate ? '' : 'text-subtle'}>{shown}</span>
        {bare ? <ChevronDown className="text-muted" aria-hidden="true" /> : <CalendarIcon className="text-muted" aria-hidden="true" />}
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={floatingRef}
            onKeyDown={handleKeyDown}
            className="z-100 animate-pop-in motion-reduce:animate-none"
            style={floatingStyle}
          >
            <Calendar selected={validDate} onSelect={handleSelect} disablePast={disablePast} max={max} shortcuts={shortcuts} autoFocus />
          </div>,
          document.body,
        )}
    </FieldShell>
  );
}
