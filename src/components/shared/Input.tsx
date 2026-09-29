import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import type { LucideIcon } from 'lucide-react';
import { formInputBaseClasses, formInputErrorClasses } from '../../utils/styles';
import Label from './Label';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  rightElement?: ReactNode;
  error?: string;
  label?: string;
  required?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export default function Input({
  className = '',
  icon: Icon,
  rightElement,
  error,
  label,
  required,
  id,
  name,
  ref,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id || name || generatedId;
  const errorId = `${inputId}-error`;

  const baseClasses = `${formInputBaseClasses} py-2.5`;
  const errorClasses = error ? formInputErrorClasses : '';
  const iconPaddingLeft = Icon ? 'pl-10' : '';
  const iconPaddingRight = rightElement ? 'pr-10' : '';

  return (
    <div className="block relative w-full">
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <span className="relative block w-full">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
        <input
          id={inputId}
          name={name}
          ref={ref}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${baseClasses} ${errorClasses} ${iconPaddingLeft} ${iconPaddingRight} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            {rightElement}
          </div>
        )}
      </span>
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
