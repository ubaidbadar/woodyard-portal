import { useId, type InputHTMLAttributes, type Ref } from 'react';

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Radio({
  className = '',
  label,
  error,
  id,
  ref,
  ...props
}: RadioProps) {
  const generatedId = useId();
  const radioId = id || generatedId;
  const errorId = `${radioId}-error`;

  return (
    <label htmlFor={radioId} className={`flex items-start gap-3 cursor-pointer ${className}`}>
      <span className="relative flex items-center justify-center pt-0.5">
        <input
          id={radioId}
          type="radio"
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="peer h-5 w-5 appearance-none rounded-full border border-border bg-card checked:border-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          {...props}
        />
        <span
          aria-hidden="true"
          className="absolute w-2.5 h-2.5 rounded-full bg-gold pointer-events-none opacity-0 peer-checked:opacity-100 transition-transform scale-50 peer-checked:scale-100"
        />
      </span>
      {label && (
        <span className="flex flex-col">
          <span className="text-sm font-medium text-text leading-5 select-none">
            {label}
          </span>
          {error && (
            <p id={errorId} className="mt-1 text-xs text-red-600" role="alert">
              {error}
            </p>
          )}
        </span>
      )}
    </label>
  );
}
