import { useId, type SelectHTMLAttributes, type Ref } from 'react';
import { ChevronDown } from 'lucide-react';
import { formInputBaseClasses, formInputErrorClasses } from '../../utils/styles';
import Label from './Label';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  label?: string;
  error?: string;
  placeholder?: string;
  required?: boolean;
  ref?: Ref<HTMLSelectElement>;
}

export default function Select({
  className = '',
  label,
  error,
  options,
  placeholder,
  required,
  id,
  name,
  ref,
  ...props
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || name || generatedId;
  const errorId = `${selectId}-error`;

  const baseClasses = `${formInputBaseClasses} py-2.5 pr-10 appearance-none cursor-pointer`;
  const errorClasses = error ? formInputErrorClasses : '';

  return (
    <div className="relative w-full">
      {label && (
        <Label htmlFor={selectId} required={required}>
          {label}
        </Label>
      )}
      <div className="relative w-full">
        <select
          id={selectId}
          name={name}
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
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
          <ChevronDown size={18} aria-hidden="true" />
        </div>
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
