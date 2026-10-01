import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { formInputBaseClasses, formInputErrorClasses } from '../utils/styles';
import { FieldShell, useFieldControl } from './field';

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
  ...props
}: SelectProps) {
  const { errorId, controlProps } = useFieldControl(id || name, error);
  const errorClasses = error ? formInputErrorClasses : '';

  return (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={label} required={required} error={error}>
      <div className="relative w-full">
        <select
          {...controlProps}
          name={name}
          className={`${formInputBaseClasses} py-2.5 pr-10 appearance-none cursor-pointer ${errorClasses} ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="text-subtle">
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
    </FieldShell>
  );
}
