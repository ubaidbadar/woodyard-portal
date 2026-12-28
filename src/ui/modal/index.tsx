import type { ReactNode } from 'react';
import { renderFooter, type OverlayFooter, type OverlayProps } from '../../hoc/withOverlay';
import OverlayPanel from '../overlay_panel';
import { DialogFooter, DialogHeader } from '../dialog_parts';

export interface ModalProps extends OverlayProps {
  title?: string;
  /** Content, or a function of `close` for content that dismisses the dialog. */
  children: ReactNode | ((close: () => void) => ReactNode);
  footer?: OverlayFooter;
  className?: string;
}

export default function Modal({ state, close, title, children, footer, className = '' }: ModalProps) {
  return (
    <OverlayPanel
      state={state}
      close={close}
      from="bottom"
      aria-label={title}
      aria-modal="true"
      className={`sheet max-h-[88dvh] ${className}`}
    >
      <DialogHeader title={title} closeLabel="Close modal" close={close} />
      <div className={`sheet-body -mt-2 overflow-y-auto px-5 pt-3 ${footer ? 'pb-2' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]'}`}>{typeof children === 'function' ? children(close) : children}</div>
      {footer && <DialogFooter>{renderFooter(footer, close)}</DialogFooter>}
    </OverlayPanel>
  );
}
