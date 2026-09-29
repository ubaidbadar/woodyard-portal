import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Checkbox({
  className = '',
  label,
  error,
  id,
  ref,
  ...props
}: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id || generatedId;
  const errorId = `${checkboxId}-error`;

  return (
    <label htmlFor={checkboxId} className={`flex items-start gap-3 cursor-pointer ${className}`}>
      <span className="relative flex items-center justify-center pt-0.5">
        <input
          id={checkboxId}
          type="checkbox"
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="peer h-5 w-5 appearance-none rounded border border-border bg-card checked:border-gold checked:bg-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          {...props}
        />
        <Check
          size={14}
          aria-hidden="true"
          className="absolute text-card pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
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
