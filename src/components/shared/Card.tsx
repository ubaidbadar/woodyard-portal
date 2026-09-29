import type { ReactNode, HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  interactive?: boolean;
}

export default function Card({
  children,
  className = '',
  padding = 'md',
  interactive = false,
  ...props
}: CardProps) {

  const paddings = {
    none: 'p-0',
    sm: 'p-3',
    md: 'p-5',
    lg: 'p-5 sm:p-8',
    xl: 'p-5 sm:p-10',
  };

  const interactiveClasses = interactive
    ? 'hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer'
    : '';

  return (
    <div
      className={`bg-card rounded-2xl shadow-tonora ${paddings[padding]} ${interactiveClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
