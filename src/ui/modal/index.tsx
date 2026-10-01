import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { renderFooter, type OverlayFooter, type OverlayProps } from '../../hoc/withOverlay';
import Card from '../card';
import { DialogFooter, DialogHeader } from '../dialog_parts';

export interface ModalProps extends OverlayProps {
  title?: string;
  children: ReactNode;
  footer?: OverlayFooter;
  className?: string;
}


export default function Modal({ state, close, title, children, footer, className = '' }: ModalProps) {
  return createPortal(
    <div
      onClick={(e) => e.target === e.currentTarget && close()}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4 backdrop-blur-sm transition-opacity sm:p-6 ${
        state === 'close' ? 'pointer-events-none opacity-0' : ''
      }`}
    >
      <Card
        className={`relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col shadow-lg ${className}`}
        padding="none"
        role="dialog"
      >
        <DialogHeader title={title} closeLabel="Close modal" close={close} />
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <DialogFooter className="rounded-b-card">{renderFooter(footer, close)}</DialogFooter>}
      </Card>
    </div>,
    document.body,
  );
}
