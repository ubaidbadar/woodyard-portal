import { type HTMLAttributes } from 'react';

const baseClasses = 'inline-flex items-center px-2.5 py-0.5 text-xs font-medium';

const variants = {
  primary: 'bg-ink text-canvas',
  secondary: 'bg-accent/10 text-accent border border-accent/20',
  success: 'bg-success-100 text-success-800 border border-success-200',
  warning: 'bg-warning-100 text-warning-800 border border-warning-200',
  error: 'bg-danger-100 text-danger-800 border border-danger-200',
  neutral: 'bg-border text-ink',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variants;
  pill?: boolean;
}

export default function Badge({
  children,
  variant = 'primary',
  pill = false,
  className = '',
  ...props
}: BadgeProps) {
  const shapeClasses = pill ? 'rounded-pill' : 'rounded-chip';

  return (
    <span
      className={`${baseClasses} ${shapeClasses} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
