import { type HTMLAttributes, type Ref } from 'react';

const baseClasses = 'inline-flex items-center px-2.5 py-0.5 text-xs font-medium';

const variants = {
  primary: 'bg-ink text-cream',
  secondary: 'bg-gold/10 text-gold border border-gold/20',
  success: 'bg-green-100 text-green-800 border border-green-200',
  warning: 'bg-amber-100 text-amber-800 border border-amber-200',
  error: 'bg-red-100 text-red-800 border border-red-200',
  neutral: 'bg-border text-ink',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variants;
  pill?: boolean;
  ref?: Ref<HTMLSpanElement>;
}

export default function Badge({
  children,
  variant = 'primary',
  pill = false,
  className = '',
  ref,
  ...props
}: BadgeProps) {
  const shapeClasses = pill ? 'rounded-full' : 'rounded';

  return (
    <span
      ref={ref}
      className={`${baseClasses} ${shapeClasses} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
