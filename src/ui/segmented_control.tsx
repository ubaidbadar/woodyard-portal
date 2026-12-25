import { useId, type ReactNode } from 'react';
import { useControllableState } from '../hooks/useControllableState';

type Option<T extends string> = T | readonly [value: T, label: ReactNode];

export interface SegmentedControlProps<T extends string = string> {
  /** Values, or [value, label] pairs. */
  options: readonly Option<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  /** 'soft': white pill on grey. 'solid': green pill on white, on the page itself. 'inset': green pill on grey, inside a card. */
  tone?: 'soft' | 'solid' | 'inset';
  /** Tabs as wide as their words, so five short ones stay in one line on a phone. */
  fit?: boolean;
  /** For a switch in a header. */
  small?: boolean;
  className?: string;
  'aria-label'?: string;
}

const tones = {
  soft: { track: 'bg-canvas p-1', pill: 'bg-surface shadow-card', text: 'text-muted hover:text-ink has-checked:text-ink', on: 'has-checked:bg-surface has-checked:shadow-card' },
  solid: { track: 'bg-raised p-1 shadow-card', pill: 'bg-action', text: 'text-body hover:text-ink has-checked:text-on-accent', on: 'has-checked:bg-action' },
  inset: { track: 'bg-canvas p-1', pill: 'bg-action', text: 'text-body hover:text-ink has-checked:text-on-accent', on: 'has-checked:bg-action' },
};

/** A native radio group: the browser provides arrow-key navigation, checked state and form semantics. */
export default function SegmentedControl<T extends string>({ options, value, defaultValue, onChange, tone = 'soft', fit = false, small = false, className = '', 'aria-label': ariaLabel }: SegmentedControlProps<T>) {
  const name = useId();
  const pairs = options.map((option) => (typeof option === 'string' ? [option, option] as const : option));
  const [selected, setSelected] = useControllableState<T>(value, defaultValue ?? pairs[0]?.[0] ?? ('' as T), onChange);
  if (pairs.length === 0) return null;

  const activeIndex = pairs.findIndex(([key]) => key === selected);
  const { track, pill, text, on } = tones[tone];
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={`flex rounded-pill ${track} ${small ? 'p-px!' : ''} ${className}`}>
      <div className={`relative grid w-full grid-flow-col ${fit ? 'auto-cols-auto' : 'auto-cols-fr'}`}>
        {/* The pill slides from the start side, so it also works right to left. */}
        {!fit && activeIndex >= 0 && <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 rounded-pill transition-[inset-inline-start] duration-300 ease-emphasized motion-reduce:transition-none ${pill}`}
          style={{ width: `${100 / pairs.length}%`, insetInlineStart: `${(activeIndex * 100) / pairs.length}%` }} />}
        {pairs.map(([key, label]) => (
          <label key={key} className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-pill text-center font-bold ${small || fit ? 'text-[0.8125rem] whitespace-nowrap' : 'text-sm'} ${small ? 'px-3' : fit ? 'px-1' : 'px-2'} ${fit ? on : ''} transition-colors has-focus-visible:outline-2 has-focus-visible:outline-accent ${text}`}>
            <input type="radio" name={name} value={key} checked={key === selected} onChange={() => setSelected(key)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
