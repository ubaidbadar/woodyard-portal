import type { ReactNode } from 'react';

interface PillProps {
  children: ReactNode;
  isActive?: boolean;
  className?: string;
  onClick?: () => void;
}

export default function Pill({ children, isActive = false, className = '', onClick }: PillProps) {
  const baseClasses = 'text-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer';
  const activeClasses = 'bg-ink text-card';
  const inactiveClasses = 'bg-card text-text shadow-tonora';

  const classes = `${baseClasses} ${isActive ? activeClasses : inactiveClasses} ${className}`;

  return (
    <div className={classes} onClick={onClick}>
      {children}
    </div>
  );
}
