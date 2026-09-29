import { useState } from 'react';
import { format, addMonths, subMonths, startOfMonth, startOfWeek, isSameMonth, isSameDay, addDays, isBefore, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import IconButton from './IconButton';

interface CalendarProps {
  selected?: Date;
  onSelect?: (date: Date) => void;
}

export default function Calendar({ selected, onSelect }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(selected || new Date()));

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const monthStart = startOfMonth(currentMonth);
  const startDate = startOfWeek(monthStart);

  const dateFormat = "d";
  const rows = [];
  let days = [];
  let day = startDate;
  let formattedDate = "";

  // Days of week
  const daysOfWeek = [];
  let startDateOfWeek = startOfWeek(currentMonth);
  for (let i = 0; i < 7; i++) {
    daysOfWeek.push(
      <div key={i} className="text-center font-medium text-xs text-muted pb-2">
        {format(addDays(startDateOfWeek, i), "EEEEE")}
      </div>
    );
  }

  for (let week = 0; week < 6; week++) {
    for (let i = 0; i < 7; i++) {
      formattedDate = format(day, dateFormat);
      const cloneDay = day;

      const isSelected = selected ? isSameDay(day, selected) : false;
      const isCurrentMonth = isSameMonth(day, monthStart);
      const isPast = isBefore(day, startOfDay(new Date()));

      days.push(
        <button
          key={day.toISOString()}
          disabled={isPast}
          onClick={() => onSelect?.(cloneDay)}
          className={`h-9 w-9 rounded-full flex items-center justify-center text-sm transition-colors ${!isCurrentMonth ? 'text-muted/30' :
              isSelected ? 'bg-gold text-white font-semibold shadow-md ring-2 ring-gold/30 ring-offset-1 ring-offset-card' :
                isPast ? 'text-muted/30 cursor-not-allowed line-through decoration-muted/20' :
                  'text-ink hover:bg-gold/10 hover:text-gold font-medium'
            }`}
        >
          <span>{formattedDate}</span>
        </button>
      );
      day = addDays(day, 1);
    }
    rows.push(
      <div className="grid grid-cols-7 gap-1" key={day.toISOString()}>
        {days}
      </div>
    );
    days = [];
  }

  return (
    <div className="p-4 bg-card border border-border rounded-xl shadow-lg w-fit font-sans">
      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="font-semibold text-ink tracking-tight">{format(currentMonth, "MMMM yyyy")}</h2>
        <div className="flex gap-1">
          <IconButton icon={ChevronLeft} onClick={prevMonth} variant="ghost" className="h-8 w-8 !p-0" aria-label="Previous month" />
          <IconButton icon={ChevronRight} onClick={nextMonth} variant="ghost" className="h-8 w-8 !p-0" aria-label="Next month" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 mb-2">
        {daysOfWeek}
      </div>
      <div className="space-y-1">
        {rows}
      </div>
    </div>
  );
}
