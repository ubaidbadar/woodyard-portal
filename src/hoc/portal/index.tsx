import { type HTMLAttributes, type Ref } from 'react';
import { createPortal } from 'react-dom';

export interface PortalProps extends HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
  ref?: Ref<HTMLDivElement>;
}

export default function Portal({ onClose, className = '', ref, ...props }: PortalProps) {
  if (typeof document === 'undefined') {
    return null;
  }

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && onClose) {
      onClose();
    }
  };

  return createPortal(
    <div
      ref={ref}
      onClick={onClose ? handleClick : undefined}
      className={`fixed inset-0 z-50 flex bg-ink/30 backdrop-blur-sm transition-opacity ${className}`}
      {...props}
    />,
    document.body,
  );
}