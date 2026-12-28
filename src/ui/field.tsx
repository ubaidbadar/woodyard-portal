import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import Label from './label';

/** Stable id + aria wiring shared by every form control. */
export function useFieldControl(id: string | undefined, error: string | undefined, required?: boolean) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const errorId = `${controlId}-error`;

  return {
    errorId,
    controlProps: {
      id: controlId,
      'aria-invalid': Boolean(error),
      'aria-required': required || undefined,
      'aria-describedby': error ? errorId : undefined,
    },
  };
}

interface FieldErrorProps {
  id: string;
  children?: string;
  className?: string;
}

export function FieldError({ id, children, className = 'mt-1.5 text-note' }: FieldErrorProps) {
  if (!children) return null;

  return (
    <span id={id} className={`${className} flex items-start gap-1.5 font-semibold text-danger-700`} role="alert">
      <CircleAlert aria-hidden="true" className="mt-px" />
      {children}
    </span>
  );
}

interface FieldShellProps {
  controlId: string;
  errorId: string;
  label?: string;
  required?: boolean;
  error?: string;
  /** A short help line; the error takes its place. */
  hint?: string;
  children: ReactNode;
}

/** The label in the box or on its edge (`.field` in index.css), the error below: the layout of text-like controls (Input, Select, Textarea). */
export function FieldShell({ controlId, errorId, label, required, error, hint, children }: FieldShellProps) {
  return (
    <div className="field">
      {label && (
        <Label htmlFor={controlId} required={required}>
          {label}
        </Label>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-note text-muted">{hint}</p>}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}

export interface ChoiceFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  error?: string;
}

interface ChoiceFieldBaseProps extends ChoiceFieldProps {
  type: 'checkbox' | 'radio';
  inputClassName: string;
  /** Drawn over the native control, e.g. a check icon. */
  indicator?: ReactNode;
}

/** Control left, label right: the layout shared by Checkbox and Radio. */
export function ChoiceField({
  type,
  inputClassName,
  indicator,
  className = '',
  label,
  error,
  id,
  ...props
}: ChoiceFieldBaseProps) {
  const { errorId, controlProps } = useFieldControl(id, error);

  return (
    <label htmlFor={controlProps.id} className={`flex min-h-11 items-center gap-3 cursor-pointer ${className}`}>
      <span className="relative flex items-center justify-center">
        <input type={type} {...controlProps} className={inputClassName} {...props} />
        {indicator}
      </span>
      {label && (
        <span className="text-sm font-medium text-body leading-5 select-none">
          {label}
          <FieldError id={errorId} className="mt-1 text-xs">
            {error}
          </FieldError>
        </span>
      )}
    </label>
  );
}
