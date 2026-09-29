import type { InputHTMLAttributes, Ref } from 'react';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Radio({ className = '', label, error, ref, ...props }: RadioProps) {
  return (
    <label className="flex items-start gap-3">
      <span className="relative flex items-center justify-center pt-0.5">
        <input
          type="radio"
          ref={ref}
          className="peer h-5 w-5 appearance-none rounded-full border border-border bg-card checked:border-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          {...props}
        />
        <span className="absolute w-2.5 h-2.5 rounded-full bg-gold pointer-events-none opacity-0 peer-checked:opacity-100 transition-transform scale-50 peer-checked:scale-100" />
      </span>
      {label && (
        <span className="flex flex-col">
          <span className="text-sm font-medium text-text cursor-pointer leading-5 select-none">
            {label}
          </span>
          {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
        </span>
      )}
    </label>
  );
}
