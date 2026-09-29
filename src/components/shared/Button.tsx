import { type ReactNode, type ElementType, type ComponentProps, type Ref } from 'react';
import { useFormStatus } from 'react-dom';
import type { LucideIcon } from 'lucide-react';

const baseClasses =
  'cursor-pointer rounded-full inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card disabled:opacity-50 disabled:cursor-not-allowed';

const variants = {
  primary: 'bg-ink text-card hover:bg-text',
  secondary: 'bg-gold text-card hover:bg-gold/80 hover:text-ink',
  outline: 'bg-transparent border border-ink text-ink hover:bg-ink hover:text-card',
  ghost: 'bg-transparent text-text hover:bg-border',
  danger: 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700',
  premium:
    'bg-linear-to-r from-gold to-yellow-600 text-white shadow-xl shadow-gold/20 hover:shadow-2xl hover:-translate-y-0.5',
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
  ref?: Ref<any>;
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
  ref,
  ...props
}: ButtonProps<T>) {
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
