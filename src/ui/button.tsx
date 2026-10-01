import { type ReactNode, type ElementType, type ComponentProps } from 'react';
import { useButtonState } from './useButtonState';
import type { LucideIcon } from 'lucide-react';

const baseClasses =
  'cursor-pointer rounded-pill inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-accent focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed';

const variants = {
  primary: 'bg-ink text-surface hover:bg-body',
  secondary: 'bg-accent text-surface hover:bg-accent/80 hover:text-ink',
  outline: 'bg-transparent border border-ink text-ink hover:bg-ink hover:text-surface',
  ghost: 'bg-transparent text-body hover:bg-border',
  danger: 'bg-danger-50 text-danger-600 hover:bg-danger-100 hover:text-danger-700',
  premium:
    'bg-linear-to-r from-accent to-accent-alt text-on-accent shadow-xl shadow-accent/20 hover:shadow-2xl hover:-translate-y-0.5',
};

const sizes = {
  sm: 'h-7 px-3 text-xs',
  md: 'h-10 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
};

const iconSizes = {
  sm: 14,
  md: 16,
  lg: 18,
};

type ButtonBaseProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  icon?: LucideIcon;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
};

export type ButtonProps<T extends ElementType = 'button'> = ButtonBaseProps<T> &
  Omit<ComponentProps<T>, keyof ButtonBaseProps<T>>;

export default function Button<T extends ElementType = 'button'>({
  as,
  children,
  icon: Icon,
  variant = 'primary',
  size = 'md',
  className = '',
  iconPosition = 'left',
  disabled,
  loading = false,
  ...props
}: ButtonProps<T>) {
  const { isPending, isDisabled } = useButtonState(as, loading, disabled);
  const Component: ElementType = as || 'button';
  const iconSize = iconSizes[size];

  return (
    <Component
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isDisabled}
      aria-busy={isPending ? 'true' : undefined}
      {...props}
    >
      {Icon && iconPosition === 'left' && (
        <Icon size={iconSize} className="shrink-0" aria-hidden="true" />
      )}
      {children}
      {Icon && iconPosition === 'right' && (
        <Icon size={iconSize} className="shrink-0" aria-hidden="true" />
      )}
    </Component>
  );
}
