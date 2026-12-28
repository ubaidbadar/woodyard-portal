import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';
import Calendar, { type CalendarProps } from './calendar';
import { FieldShell, useFieldControl } from './field';
import Modal from './modal/modal';
import { useLanguage } from '../i18n/language';
import { formInputBaseClasses, pickTextClasses } from '../utils/styles';

export interface DatePickerProps extends Pick<CalendarProps, 'disablePast' | 'max' | 'shortcuts'> {
  selected?: string; // ISO string
  onChange?: (date: string) => void;
  placeholder?: string;
  /** Over the calendar. */
  title?: string;
  disabled?: boolean;
  /** `text` is just the date and a small arrow, for a page's top line; `label` is then only read aloud. */
  variant?: 'field' | 'text';
  label?: string;
  error?: string;
  className?: string;
}

/** A day, chosen on a calendar in the same pop-up as everything else: from the bottom on a phone. */
export default function DatePicker({ selected, onChange, placeholder = 'Pick a date', title = 'Choose date', disabled = false, variant = 'field', label, error, className = '', ...calendar }: DatePickerProps) {
  const { t } = useLanguage();
  const { errorId, controlProps } = useFieldControl(undefined, error);
  const selectedDate = selected ? new Date(selected) : undefined;
  const validDate = selectedDate && !isNaN(selectedDate.getTime()) ? selectedDate : undefined;
  const bare = variant === 'text';
  // A page's top line has little room, so this year goes without saying there.
  const pattern = bare && validDate?.getFullYear() === new Date().getFullYear() ? 'd MMM' : 'd MMM yyyy';

  return (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={bare ? undefined : label} error={error}>
      <Modal
        title={title}
        component={({ state, open }) => (
          <button
            {...controlProps}
            type="button"
            disabled={disabled}
            aria-haspopup="dialog"
            aria-expanded={state === 'active'}
            aria-label={bare && label ? `${label}: ${validDate ? format(validDate, 'd MMM yyyy') : placeholder}` : undefined}
            onClick={open}
            className={`${bare ? pickTextClasses : `${formInputBaseClasses} flex h-12 cursor-pointer items-center justify-between gap-2 text-start`} ${className}`}
          >
            <span className={validDate ? '' : 'text-subtle'}>{validDate ? <bdi>{t(format(validDate, pattern))}</bdi> : placeholder}</span>
            {bare ? <ChevronDown className="text-muted" aria-hidden="true" /> : <CalendarIcon className="text-muted" aria-hidden="true" />}
          </button>
        )}
      >
        {(close) => <Calendar {...calendar} selected={validDate} onSelect={(date) => { onChange?.(date.toISOString()); close(); }} autoFocus />}
      </Modal>
    </FieldShell>
  );
}
