import { type ElementType, type ComponentProps, type Ref } from 'react';
import { useFormStatus } from 'react-dom';
import type { LucideIcon } from 'lucide-react';

const baseClasses =
  'cursor-pointer inline-flex items-center justify-center rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card disabled:opacity-50 disabled:cursor-not-allowed shrink-0';

const variants = {
  primary: 'bg-ink text-card hover:bg-text',
  secondary: 'bg-gold text-card hover:bg-gold/80 hover:text-ink',
  outline: 'bg-transparent border border-border text-ink hover:bg-border hover:text-card',
  ghost: 'bg-transparent text-muted hover:bg-border hover:text-ink',
  danger: 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700',
};

const sizes = {
  sm: 'p-1.5',
  md: 'p-2',
  lg: 'p-3',
};

const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
};

type IconButtonBaseProps<T extends ElementType> = {
  as?: T;
  icon: LucideIcon;
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  'aria-label': string;
  className?: string;
  loading?: boolean;
  ref?: Ref<any>;
};

export type IconButtonProps<T extends ElementType = 'button'> = IconButtonBaseProps<T> &
  Omit<ComponentProps<T>, keyof IconButtonBaseProps<T>>;

export default function IconButton<T extends ElementType = 'button'>({
  as,
  icon: Icon,
  variant = 'ghost',
  size = 'md',
  className = '',
  disabled,
  loading = false,
  ref,
  ...props
}: IconButtonProps<T>) {
  const formStatus = useFormStatus();
  const isPending = loading || (as === undefined || as === 'button' ? formStatus.pending : false);
  const isDisabled = disabled ?? isPending;

  const Component = as || 'button';
  const iconSize = iconSizes[size];

  return (
    <Component
      ref={ref}
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isDisabled}
      aria-busy={isPending ? 'true' : undefined}
      {...(props as any)}
    >
      <Icon size={iconSize} aria-hidden="true" />
    </Component>
  );
}
