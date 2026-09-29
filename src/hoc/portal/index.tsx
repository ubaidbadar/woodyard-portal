import { type HTMLAttributes } from 'react';
import { createPortal } from 'react-dom';

export interface PortalProps extends HTMLAttributes<HTMLDivElement> {
  onClose?: () => void;
}

export default function Portal({ onClose, className = '', ...props }: PortalProps) {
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
      onClick={onClose ? handleClick : undefined}
      className={`fixed inset-0 z-50 flex bg-ink/30 backdrop-blur-sm transition-opacity ${className}`}
      {...props}
    />,
    document.body,
  );
}