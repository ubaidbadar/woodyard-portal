import type { InputHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { formInputBaseClasses } from '../utils/styles';
import { FieldShell, useFieldControl } from './field';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  rightElement?: ReactNode;
  error?: string;
  hint?: string;
  label?: string;
  required?: boolean;
}

export default function Input({
  className = '',
  icon: Icon,
  rightElement,
  error,
  hint,
  label,
  required,
  id,
  name,
  ...props
}: InputProps) {
  const { errorId, controlProps } = useFieldControl(id, error, required);

  return (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={label} required={required} error={error} hint={hint}>
      <span className="relative block">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 start-4 -translate-y-1/2 text-muted"
          />
        )}
        <input
          {...controlProps}
          name={name}
          className={`${formInputBaseClasses} h-12 ${Icon ? 'ps-11' : ''} ${rightElement ? 'pe-12' : ''} ${className}`}
          {...props}
        />
        {rightElement && <span className="absolute inset-y-0 end-3 flex items-center">{rightElement}</span>}
      </span>
    </FieldShell>
  );
}
