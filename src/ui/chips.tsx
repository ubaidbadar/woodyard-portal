import type { ReactNode } from 'react';
import useFilledRows from '../hooks/useFilledRows';

export interface ChipsProps<T extends string> {
  /** [value, label] pairs. */
  options: readonly (readonly [T, string])[];
  value: T | T[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
  /** Above a list: all in one line that scrolls to the side, from edge to edge of the page. */
  line?: boolean;
  /** Extra chips after the options, such as "+ Choose". */
  children?: ReactNode;
}

/** Pills to pick one from, or several when `value` is a list. In a form long rows go on to the next line, and a short one moves up where there is room. */
export default function Chips<T extends string>({ options, value, onChange, label, className = '', line = false, children }: ChipsProps<T>) {
  const several = Array.isArray(value);
  const row = useFilledRows(options.map(([, text]) => text).join());
  return <div ref={line ? undefined : row} role="group" aria-label={label} className={`flex gap-2 ${line ? 'hide-scrollbar -mx-4 overflow-x-auto px-4 py-0.5' : 'flex-wrap'} ${className}`}>
    {options.map(([key, text]) => {
      const on = several ? value.includes(key) : value === key;
      return <button key={key} type="button" className="chip" aria-pressed={on} onClick={() => onChange(key)}>
        {several && on && <span aria-hidden="true">✓</span>}{text}
      </button>;
    })}
    {children}
  </div>;
}
