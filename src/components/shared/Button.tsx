import type { ReactNode, ElementType, ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';

type ButtonBaseProps<T extends ElementType> = {
  as?: T;
  children: ReactNode;
  icon?: LucideIcon;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'premium';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  iconPosition?: 'left' | 'right';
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
  ...props
}: ButtonProps<T>) {

  const Component = as || 'button';
  const baseClasses = 'cursor-pointer rounded-full inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-ink text-card hover:bg-text',
    secondary: 'bg-gold text-card hover:bg-gold/80 hover:text-ink',
    outline: 'bg-transparent border border-ink text-ink hover:bg-ink hover:text-card',
    ghost: 'bg-transparent text-text hover:bg-border',
    danger: 'bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700',
    premium: 'bg-linear-to-r from-gold to-yellow-600 text-white shadow-xl shadow-gold/20 hover:shadow-2xl hover:-translate-y-0.5',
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

  return (
    <Component
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props as any}
    >
      {Icon && iconPosition === 'left' && <Icon size={iconSizes[size]} className="shrink-0" aria-hidden="true" />}
      {children}
      {Icon && iconPosition === 'right' && <Icon size={iconSizes[size]} className="shrink-0" aria-hidden="true" />}
    </Component>
  );
}
