import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { Check } from 'lucide-react';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Checkbox({ className = '', label, error, ref, ...props }: CheckboxProps) {
  return (
    <label className="flex items-start gap-3">
      <span className="relative flex items-center justify-center pt-0.5">
        <input
          type="checkbox"
          ref={ref}
          className="peer h-5 w-5 appearance-none rounded border border-border bg-card checked:border-gold checked:bg-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          {...props}
        />
        <Check
          size={14}
          className="absolute text-card pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
        />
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
