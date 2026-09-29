import { useState, useCallback, useMemo } from 'react';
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
import IconButton from './IconButton';

export interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
  className?: string;
}

export default function Calendar({ selected, onSelect, className = '' }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(() =>
    startOfMonth(selected || new Date()),
  );

  const nextMonth = useCallback(() => setCurrentMonth((m) => addMonths(m, 1)), []);
  const prevMonth = useCallback(() => setCurrentMonth((m) => subMonths(m, 1)), []);

  const monthStart = useMemo(() => startOfMonth(currentMonth), [currentMonth]);
  const startDate = useMemo(() => startOfWeek(monthStart), [monthStart]);

  // Days of week header
  const daysOfWeek = useMemo(() => {
    const days = [];
    const start = startOfWeek(new Date());
    for (let i = 0; i < 7; i++) {
      days.push(
        <div key={i} className="text-center font-medium text-xs text-muted pb-2">
          {format(addDays(start, i), 'EEEEE')}
        </div>,
      );
    }
    return days;
  }, []);

  const calendarGrid = useMemo(() => {
    const today = startOfDay(new Date());
    const weeks = [];
    let currentDay = startDate;

    for (let week = 0; week < 6; week++) {
      const days = [];
      for (let i = 0; i < 7; i++) {
        const cloneDay = currentDay;
        const formattedDate = format(currentDay, 'd');
        const isSelected = selected ? isSameDay(currentDay, selected) : false;
        const isCurrentMonth = isSameMonth(currentDay, monthStart);
        const isPast = isBefore(currentDay, today);

        days.push(
          <button
            key={cloneDay.toISOString()}
            type="button"
            disabled={isPast}
            onClick={() => onSelect?.(cloneDay)}
            className={`h-9 w-9 rounded-full flex items-center justify-center text-sm transition-colors ${
              !isCurrentMonth
                ? 'text-muted/30'
                : isSelected
                ? 'bg-gold text-white font-semibold shadow-md ring-2 ring-gold/30 ring-offset-1 ring-offset-card'
                : isPast
                ? 'text-muted/30 cursor-not-allowed line-through decoration-muted/20'
                : 'text-ink hover:bg-gold/10 hover:text-gold font-medium cursor-pointer'
            }`}
          >
            <span>{formattedDate}</span>
          </button>,
        );
        currentDay = addDays(currentDay, 1);
      }
      weeks.push(
        <div className="grid grid-cols-7 gap-1" key={`week-${week}`}>
          {days}
        </div>,
      );
    }
    return weeks;
  }, [startDate, monthStart, selected, onSelect]);

  return (
    <div
      role="region"
      aria-label="Calendar"
      className={`p-4 bg-card border border-border rounded-xl shadow-lg w-fit font-sans ${className}`}
    >
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="font-semibold text-ink tracking-tight">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <div className="flex gap-1">
          <IconButton
            icon={ChevronLeft}
            onClick={prevMonth}
            variant="ghost"
            className="h-8 w-8 !p-0"
            aria-label="Previous month"
          />
          <IconButton
            icon={ChevronRight}
            onClick={nextMonth}
            variant="ghost"
            className="h-8 w-8 !p-0"
            aria-label="Next month"
          />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">{daysOfWeek}</div>
      <div className="space-y-1">{calendarGrid}</div>
    </div>
  );
}
