import type { HTMLAttributes, ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogHeaderProps {
  title?: string;
  closeLabel: string;
  close: () => void;
}

export function DialogHeader({ title, closeLabel, close }: DialogHeaderProps) {
  return (
    <div className="flex shrink-0 items-center gap-4 bg-surface px-5 pt-1.5 pb-1 wide:pt-4">
      {title && (
        <h2 className="h4">{title}</h2>
      )}
      <button type="button" className="btn btn-ghost btn-icon -me-3 ms-auto" onClick={close} aria-label={closeLabel}>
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
      className={`flex shrink-0 justify-end gap-3 bg-surface px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
