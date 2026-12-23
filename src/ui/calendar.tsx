import { useEffect, useRef, useState } from 'react';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  startOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
  isBefore,
  startOfDay,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DAYS_SHOWN = 42; // six full weeks
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));

export interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  /** Past days cannot be picked (scheduling). Set to false for dates such as a birthday. */
  disablePast?: boolean;
  /** Days after this one cannot be picked. */
  max?: Date;
  /** Moves focus into the calendar on mount (selected day, else today, else the first control), for popovers. */
  autoFocus?: boolean;
  className?: string;
}

export default function Calendar({
  selected,
  onSelect,
  disablePast = true,
  max,
  autoFocus = false,
  className = '',
}: CalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(selected || new Date()));
  const today = startOfDay(new Date());
  const gridStart = startOfWeek(month);
  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(gridStart, i));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!autoFocus || !root) return;
    // The selected day can be disabled (a past date), so fall back to something that can take focus.
    const target =
      root.querySelector<HTMLElement>('button[aria-pressed="true"]:enabled') ??
      root.querySelector<HTMLElement>('button[aria-current="date"]:enabled') ??
      root.querySelector<HTMLElement>('button:enabled');
    target?.focus();
  }, [autoFocus]);

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label="Calendar"
      className={`p-4 bg-surface border border-border rounded-card shadow-lg w-fit font-body ${className}`}
    >
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="h5 font-body tracking-tight">{format(month, 'MMMM yyyy')}</h2>
        <div className="flex gap-1">
          <MonthButton icon={ChevronLeft} label="Previous month" onClick={() => setMonth(subMonths(month, 1))} />
          <MonthButton icon={ChevronRight} label="Next month" onClick={() => setMonth(addMonths(month, 1))} />
        </div>
      </div>
      {/* Weekday headings and all days share one grid, so rows need no wrapper elements. */}
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map((weekday) => (
          <abbr
            key={weekday.getDay()}
            title={format(weekday, 'EEEE')}
            className="pb-3 text-center text-xs font-medium text-muted no-underline"
          >
            {format(weekday, 'EEEEE')}
          </abbr>
        ))}
        {days.map((day) => (
          <CalendarDay
            key={day.toISOString()}
            day={day}
            isCurrentMonth={isSameMonth(day, month)}
            isSelected={selected ? isSameDay(day, selected) : false}
            isToday={isSameDay(day, today)}
            isBlocked={(disablePast && isBefore(day, today)) || (max !== undefined && isBefore(max, day))}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

interface MonthButtonProps {
  icon: typeof ChevronLeft;
  label: string;
  onClick: () => void;
}

function MonthButton({ icon: Icon, label, onClick }: MonthButtonProps) {
  return (
    <button type="button" className="btn btn-ghost btn-icon text-xs" onClick={onClick} aria-label={label}>
      <Icon aria-hidden="true" className="flip" />
    </button>
  );
}

interface CalendarDayProps {
  day: Date;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isToday: boolean;
  isBlocked: boolean;
  onSelect?: (date: Date) => void;
}

function CalendarDay({ day, isCurrentMonth, isSelected, isToday, isBlocked, onSelect }: CalendarDayProps) {
  return (
    <button
      type="button"
      disabled={isBlocked}
      onClick={() => onSelect?.(day)}
      aria-label={format(day, 'PPPP')}
      aria-pressed={isSelected}
      aria-current={isToday ? 'date' : undefined}
      className={`size-10 rounded-full text-sm transition-colors ${dayStateClasses(isCurrentMonth, isSelected, isBlocked)}`}
    >
      {format(day, 'd')}
    </button>
  );
}

function dayStateClasses(isCurrentMonth: boolean, isSelected: boolean, isBlocked: boolean) {
  if (isSelected) return 'bg-action font-bold text-on-accent';
  if (isBlocked) return 'cursor-not-allowed text-muted/40';
  return `cursor-pointer font-medium hover:bg-soft hover:text-accent ${isCurrentMonth ? 'text-ink' : 'text-muted/70'}`;
}
