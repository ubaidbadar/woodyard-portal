import type { ReactNode, HTMLAttributes, Ref } from 'react';

const paddings = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-5 sm:p-8',
  xl: 'p-5 sm:p-10',
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  padding?: keyof typeof paddings;
  interactive?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export default function Card({
  children,
  className = '',
  padding = 'md',
  interactive = false,
  ref,
  ...props
}: CardProps) {
  const interactiveClasses = interactive
    ? 'hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer'
    : '';

  return (
    <div
      ref={ref}
      className={`bg-card rounded-2xl shadow-tonora ${paddings[padding]} ${interactiveClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
