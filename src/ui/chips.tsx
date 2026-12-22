import type { ReactNode } from 'react';

export interface ChipsProps<T extends string> {
  /** [value, label] pairs. */
  options: readonly (readonly [T, string])[];
  value: T | T[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
  /** Extra chips after the options, such as "+ Choose". */
  children?: ReactNode;
}

/** Pills to pick one from, or several when `value` is a list. Long rows go on to the next line, so no choice is cut off. */
export default function Chips<T extends string>({ options, value, onChange, label, className = '', children }: ChipsProps<T>) {
  const several = Array.isArray(value);
  return <div role="group" aria-label={label} className={`flex flex-wrap gap-2 ${className}`}>
    {options.map(([key, text]) => {
      const on = several ? value.includes(key) : value === key;
      return <button key={key} type="button" className="chip" aria-pressed={on} data-soft={several || undefined} onClick={() => onChange(key)}>
        {several && on && <span aria-hidden="true">✓</span>}{text}
      </button>;
    })}
    {children}
  </div>;
}
