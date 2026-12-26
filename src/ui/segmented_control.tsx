import { useId, type ReactNode } from 'react';
import { useControllableState } from '../hooks/useControllableState';

type Option<T extends string> = T | readonly [value: T, label: ReactNode];

export interface SegmentedControlProps<T extends string = string> {
  /** Values, or [value, label] pairs. */
  options: readonly Option<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  /** Tabs as wide as their words, so five short ones stay in one line on a phone. */
  fit?: boolean;
  /** For a switch in a header. */
  small?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * The one look of all tabs: the light grey of the page with a thin edge, and the dark green of the bottom bar on the chosen one.
 * A native radio group: the browser provides arrow-key navigation, checked state and form semantics.
 */
export default function SegmentedControl<T extends string>({ options, value, defaultValue, onChange, fit = false, small = false, className = '', 'aria-label': ariaLabel }: SegmentedControlProps<T>) {
  const name = useId();
  const pairs = options.map((option) => (typeof option === 'string' ? [option, option] as const : option));
  const [selected, setSelected] = useControllableState<T>(value, defaultValue ?? pairs[0]?.[0] ?? ('' as T), onChange);
  if (pairs.length === 0) return null;

  const activeIndex = pairs.findIndex(([key]) => key === selected);
  // How wide each tab is, as a share of the line. A longer word needs more, and every word some room at its sides.
  const shares = pairs.map(([, label]) => (fit && typeof label === 'string' ? label.length + 3 : 1));
  const sum = (part: number[]) => part.reduce((total, share) => total + share, 0);
  const percent = (part: number[]) => `${(sum(part) * 100) / sum(shares)}%`;
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={`flex rounded-pill border border-border bg-canvas p-0.5 ${className}`}>
      <div className="relative grid w-full" style={{ gridTemplateColumns: shares.map((share) => `minmax(${fit ? 0 : 'auto'}, ${share}fr)`).join(' ') }}>
        {/* The pill slides from the start side, so it also works right to left. */}
        {activeIndex >= 0 && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 rounded-pill bg-banner transition-[inset-inline-start,width] duration-300 ease-emphasized motion-reduce:transition-none"
          style={{ width: percent([shares[activeIndex]!]), insetInlineStart: percent(shares.slice(0, activeIndex)) }} />}
        {pairs.map(([key, label]) => (
          <label key={key} className={`relative flex ${small ? 'min-h-9' : 'min-h-10.5'} cursor-pointer items-center justify-center rounded-pill text-center font-bold ${small || fit ? 'text-[0.8125rem] whitespace-nowrap' : 'text-sm'} ${small ? 'px-3' : fit ? 'px-1' : 'px-2'} text-body transition-colors hover:text-ink has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-accent`}>
            <input type="radio" name={name} value={key} checked={key === selected} onChange={() => setSelected(key)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
