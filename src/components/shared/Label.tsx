import type { LabelHTMLAttributes, ReactNode, Ref } from 'react';

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
  required?: boolean;
  ref?: Ref<HTMLLabelElement>;
}

export default function Label({
  children,
  required = false,
  className = '',
  ref,
  ...props
}: LabelProps) {
  return (
    <label
      ref={ref}
      className={`block text-sm font-medium text-text mb-1.5 ${className}`}
      {...props}
    >
      {children}
      {required && (
        <span className="text-red-500 ml-1" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}
