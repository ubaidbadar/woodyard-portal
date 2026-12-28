import type { LabelHTMLAttributes, ReactNode } from 'react';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
  required?: boolean;
}

/** The red star of what has to be filled in. */
export const Star = ({ shown }: { shown?: boolean }) => shown && <span className="ms-1 text-danger-500" aria-hidden="true">*</span>;

export default function Label({
  children,
  required = false,
  ...props
}: LabelProps) {
  return (
    <label
      {...props}
    >
      {children}
      <Star shown={required} />
    </label>
  );
}
