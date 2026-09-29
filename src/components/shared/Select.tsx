import type { SelectHTMLAttributes, Ref } from 'react';
import { ChevronDown } from 'lucide-react';
import { formInputBaseClasses, formInputErrorClasses } from '../../utils/styles';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  ref?: Ref<HTMLSelectElement>;
}

export default function Select({ className = '', error, options, placeholder, ref, ...props }: SelectProps) {
  const baseClasses = `${formInputBaseClasses} py-2.5 pr-10 appearance-none cursor-pointer`;
  const errorClasses = error ? formInputErrorClasses : '';

  return (
    <div className="relative w-full">
      <select
        ref={ref}
        className={`${baseClasses} ${errorClasses} ${className}`}
        {...props}
      >
        {placeholder && (
          <option value="" disabled className="text-faint">
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-muted">
        <ChevronDown size={18} />
      </div>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}
