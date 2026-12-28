import type { InputHTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { formInputBaseClasses } from '../utils/styles';
import { FieldShell, useFieldControl } from './field';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
  /** Words at the start of the box, such as "Rs". */
  lead?: string;
  rightElement?: ReactNode;
  error?: string;
  hint?: string;
  label?: string;
  required?: boolean;
  /** Only the box, for a line that says beside it what it is: nothing is written above or below it. */
  bare?: boolean;
}

export default function Input({
  className = '',
  icon: Icon,
  lead,
  rightElement,
  error,
  hint,
  label,
  required,
  bare,
  id,
  name,
  placeholder = ' ', // never none: the label stands in the box for as long as this would show
  ...props
}: InputProps) {
  const { errorId, controlProps } = useFieldControl(id, error, required);

  const input = (
    <input
      {...controlProps}
      name={name}
      placeholder={placeholder}
      className={`${formInputBaseClasses} h-12 ${Icon ? 'ps-11' : lead ? 'ps-10.5' : ''} ${rightElement ? 'pe-12' : ''} ${className}`}
      {...props}
    />
  );
  // Something stands inside the box or may, so it needs a place to stand in.
  const box = Icon || lead || rightElement ? (
    <span className="relative block" data-icon={Icon && true}>
      {Icon && (
        <Icon
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 start-4 -translate-y-1/2 text-muted"
        />
      )}
      {lead && <span aria-hidden="true" className="lead pointer-events-none absolute inset-y-0 start-4 flex items-center text-muted">{lead}</span>}
      {input}
      {rightElement && <span data-end className="absolute inset-y-0 end-3 flex items-center">{rightElement}</span>}
    </span>
  ) : input;

  return bare ? box : (
    <FieldShell controlId={controlProps.id} errorId={errorId} label={label} required={required} error={error} hint={hint}>
      {box}
    </FieldShell>
  );
}
