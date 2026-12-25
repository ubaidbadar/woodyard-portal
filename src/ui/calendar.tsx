import { useEffect, useRef, useState } from 'react';
import {
  format,
  addMonths,
  addYears,
  startOfMonth,
  startOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
  isBefore,
  setMonth as withMonth,
  startOfDay,
} from 'date-fns';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

const DAYS_SHOWN = 42; // six full weeks
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));

export interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  /** Past days cannot be picked (scheduling). Set to false for dates such as a birthday. */
  disablePast?: boolean;
  /** Days after this one cannot be picked. */
  max?: Date;
  /** One-tap days above the month, such as "Today" and "Yesterday". */
  shortcuts?: { label: string; date: Date }[];
  /** From one day to another, instead of one `selected` day. */
  range?: { from: Date; to: Date };
  /** Days with a dot under them, as yyyy-MM-dd. */
  marked?: ReadonlySet<string>;
  /** Without its own white box, for inside a dialog. */
  bare?: boolean;
  /** Moves focus into the calendar on mount (selected day, else today, else the first control), for popovers. */
  autoFocus?: boolean;
  className?: string;
}

export default function Calendar({
  selected,
  onSelect,
  disablePast = true,
  max,
  shortcuts,
  range,
  marked,
  bare = false,
  autoFocus = false,
  className = '',
}: CalendarProps) {
  const [month, setMonth] = useState(() => startOfMonth(selected ?? range?.to ?? new Date()));
  // The month name opens the twelve months, where the arrows move by years.
  const [choosingMonth, setChoosingMonth] = useState(false);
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
      className={`font-body ${bare ? '' : 'w-fit rounded-card border border-border bg-surface p-4 shadow-lg'} ${className}`}
    >
      {shortcuts && (
        <div className="mb-3 flex justify-center gap-1.5">
          {shortcuts.map(({ label, date }) => (
            <button key={label} type="button" className="chip flex-1 px-2" data-on={(selected && isSameDay(date, selected)) || undefined} onClick={() => onSelect?.(date)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between mb-2">
        <MonthButton icon={ChevronLeft} label={choosingMonth ? 'Previous year' : 'Previous month'} onClick={() => setMonth(choosingMonth ? addYears(month, -1) : addMonths(month, -1))} />
        <button type="button" className="btn btn-ghost" aria-expanded={choosingMonth} onClick={() => setChoosingMonth(!choosingMonth)}>
          <span className="h5 font-body tracking-tight">{format(month, choosingMonth ? 'yyyy' : 'MMMM yyyy')}</span>
          <ChevronDown aria-hidden="true" className={choosingMonth ? 'rotate-180' : ''} />
        </button>
        <MonthButton icon={ChevronRight} label={choosingMonth ? 'Next year' : 'Next month'} onClick={() => setMonth(choosingMonth ? addYears(month, 1) : addMonths(month, 1))} />
      </div>
      {/* Both views have the height of six weeks, so the box never jumps. */}
      <div className={`h-[18.5rem] ${bare ? 'w-full' : 'w-[19rem]'}`}>
        {choosingMonth ? (
          <div className="grid h-full grid-cols-3 content-center gap-2">
            {Array.from({ length: 12 }, (_, i) => withMonth(month, i)).map((first) => (
              <button
                key={first.getMonth()}
                type="button"
                disabled={(disablePast && isBefore(first, startOfMonth(today))) || (max !== undefined && isBefore(max, first))}
                aria-pressed={isSameMonth(first, month)}
                className="chip"
                onClick={() => { setMonth(first); setChoosingMonth(false); }}
              >
                {format(first, 'MMM')}
              </button>
            ))}
          </div>
        ) : (
          // Weekday headings and all days share one grid, so rows need no wrapper elements.
          <div className="grid grid-cols-7 gap-y-1">
            {WEEKDAYS.map((weekday) => (
              <abbr
                key={weekday.getDay()}
                title={format(weekday, 'EEEE')}
                className="pb-1 text-center text-xs font-medium text-muted no-underline"
              >
                {format(weekday, 'EEEEE')}
              </abbr>
            ))}
            {days.map((day) => (
              <CalendarDay
                key={day.toISOString()}
                day={day}
                isCurrentMonth={isSameMonth(day, month)}
                isSelected={range ? isSameDay(day, range.from) || isSameDay(day, range.to) : selected ? isSameDay(day, selected) : false}
                band={range && bandOf(day, range)}
                isMarked={marked?.has(format(day, 'yyyy-MM-dd')) ?? false}
                isToday={isSameDay(day, today)}
                isBlocked={(disablePast && isBefore(day, today)) || (max !== undefined && isBefore(max, day))}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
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
    <button type="button" className="btn btn-ghost btn-icon text-ink" onClick={onClick} aria-label={label}>
      <Icon aria-hidden="true" className="flip size-6" />
    </button>
  );
}

interface CalendarDayProps {
  day: Date;
  isCurrentMonth: boolean;
  isSelected: boolean;
  /** The strip that joins the days of a range. */
  band?: string;
  isMarked: boolean;
  isToday: boolean;
  isBlocked: boolean;
  onSelect?: (date: Date) => void;
}

function bandOf(day: Date, { from, to }: { from: Date; to: Date }) {
  if (isSameDay(from, to) || isBefore(day, from) || isBefore(to, day)) return '';
  if (isSameDay(day, from)) return 'bg-linear-to-r from-transparent from-50% to-soft to-50% rtl:bg-linear-to-l';
  if (isSameDay(day, to)) return 'bg-linear-to-l from-transparent from-50% to-soft to-50% rtl:bg-linear-to-r';
  return 'bg-soft';
}

function CalendarDay({ day, isCurrentMonth, isSelected, band = '', isMarked, isToday, isBlocked, onSelect }: CalendarDayProps) {
  return (
    <span className={`flex justify-center ${band}`}>
      <button
        type="button"
        disabled={isBlocked}
        onClick={() => onSelect?.(day)}
        aria-label={format(day, 'PPPP')}
        aria-pressed={isSelected}
        aria-current={isToday ? 'date' : undefined}
        className={`relative size-10 rounded-full text-sm transition-colors ${isMarked ? `after:absolute after:inset-x-0 after:bottom-1 after:mx-auto after:size-1 after:rounded-full ${isSelected ? 'after:bg-on-accent' : 'after:bg-accent'}` : ''} ${dayStateClasses(isCurrentMonth, isSelected, isBlocked)}`}
      >
        {format(day, 'd')}
      </button>
    </span>
  );
}

function dayStateClasses(isCurrentMonth: boolean, isSelected: boolean, isBlocked: boolean) {
  if (isSelected) return 'bg-action font-bold text-on-accent';
  if (isBlocked) return 'cursor-not-allowed text-muted/40';
  return `cursor-pointer font-medium hover:bg-soft hover:text-accent ${isCurrentMonth ? 'text-ink' : 'text-muted/70'}`;
}
