import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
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

export default function Input({ className = '', icon: Icon, rightElement, error, label, required, ref, ...props }: InputProps) {
  const baseClasses = `${formInputBaseClasses} py-2.5`;
  const errorClasses = error ? formInputErrorClasses : '';
  const iconPaddingLeft = Icon ? 'pl-10' : '';
  const iconPaddingRight = rightElement ? 'pr-10' : '';

  return (
    <label className="block relative w-full">
      {label && (
        <Label htmlFor={props.id || props.name} required={required}>
          {label}
        </Label>
      )}
      <span className="relative block w-full">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted">
            <Icon size={18} />
          </span>
        )}
        <input
          ref={ref}
          className={`${baseClasses} ${errorClasses} ${iconPaddingLeft} ${iconPaddingRight} ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            {rightElement}
          </div>
        )}
      </span>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </label>
  );
}
