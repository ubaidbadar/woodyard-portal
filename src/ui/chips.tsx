import type { ReactNode } from 'react';

export interface ChipsProps<T extends string> {
  /** [value, label] pairs. */
  options: readonly (readonly [T, string])[];
  value: T | T[];
  onChange: (value: T) => void;
  label: string;
  /** Wrap to more lines instead of scrolling sideways. */
  wrap?: boolean;
  className?: string;
  /** Extra chips after the options, such as "+ Choose". */
  children?: ReactNode;
}

/** Pills to pick one from, or several when `value` is a list. Long rows scroll sideways on a phone. */
export default function Chips<T extends string>({ options, value, onChange, label, wrap = false, className = '', children }: ChipsProps<T>) {
  const several = Array.isArray(value);
  return <div role="group" aria-label={label} className={`flex gap-2 ${wrap ? 'flex-wrap' : 'hide-scrollbar overflow-x-auto p-0.5'} ${className}`}>
    {options.map(([key, text]) => {
      const on = several ? value.includes(key) : value === key;
      return <button key={key} type="button" className="chip" aria-pressed={on} data-soft={several || undefined} onClick={() => onChange(key)}>
        {several && on && <span aria-hidden="true">✓</span>}{text}
      </button>;
    })}
    {children}
  </div>;
}
