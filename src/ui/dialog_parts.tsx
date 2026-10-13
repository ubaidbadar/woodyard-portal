import type { HTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogHeaderProps {
  title?: string;
  closeLabel: string;
  close: () => void;
}

export function DialogHeader({ title, closeLabel, close }: DialogHeaderProps) {
  return (
    <div className="flex shrink-0 items-center gap-4 border-b border-border bg-surface px-6 py-4">
      {title && (
        <h2 className="h3">{title}</h2>
      )}
      <button type="button" className="btn btn-ghost btn-icon -me-2 ms-auto" onClick={close} aria-label={closeLabel}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

export interface DialogFooterProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function DialogFooter({ children, className = '', ...props }: DialogFooterProps) {
  return (
    <div
      className={`flex shrink-0 justify-end gap-3 border-t border-border bg-surface px-6 py-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
