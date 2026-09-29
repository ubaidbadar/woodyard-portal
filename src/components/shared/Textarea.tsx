import { useId, type TextareaHTMLAttributes, type Ref } from 'react';
import { formInputBaseClasses, formInputErrorClasses } from '../../utils/styles';
import Label from './Label';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  required?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export default function Textarea({
  className = '',
  label,
  error,
  required,
  id,
  name,
  ref,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const textareaId = id || name || generatedId;
  const errorId = `${textareaId}-error`;

  const baseClasses = `${formInputBaseClasses} py-3 resize-y min-h-[100px]`;
  const errorClasses = error ? formInputErrorClasses : '';

  return (
    <div className="w-full">
      {label && (
        <Label htmlFor={textareaId} required={required}>
          {label}
        </Label>
      )}
      <textarea
        id={textareaId}
        name={name}
        ref={ref}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${baseClasses} ${errorClasses} ${className}`}
        {...props}
      />
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
