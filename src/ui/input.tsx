import type { InputHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { formInputBaseClasses, formInputErrorClasses } from '../utils/styles';
import { FieldShell, useFieldControl } from './field';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  rightElement?: ReactNode;
  error?: string;
  label?: string;
  required?: boolean;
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
  ...props
}: InputProps) {
  const { errorId, controlProps } = useFieldControl(id || name, error);

  const errorClasses = error ? formInputErrorClasses : '';
  const iconPaddingLeft = Icon ? 'pl-10' : '';
  const iconPaddingRight = rightElement ? 'pr-10' : '';

  return (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={label} required={required} error={error}>
      <span className="relative block w-full">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
        <input
          {...controlProps}
          name={name}
          className={`${formInputBaseClasses} py-2.5 ${errorClasses} ${iconPaddingLeft} ${iconPaddingRight} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">{rightElement}</div>
        )}
      </span>
    </FieldShell>
  );
}
