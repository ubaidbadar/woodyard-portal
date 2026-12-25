import type { ReactNode } from 'react';
import type { OverlayProps } from '../../hoc/withOverlay';
import OverlayPanel from '../overlay_panel';

export interface BottomSheetProps extends OverlayProps {
  label?: string;
  /** Content, or a function of `close` for content that dismisses the sheet. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

export default function BottomSheet({ state, close, children, label }: BottomSheetProps) {
  return (
    <OverlayPanel
      state={state}
      close={close}
      from="bottom"
      aria-modal="true"
      aria-label={label}
      className="sheet max-h-[85dvh]"
    >
      <div className="overflow-y-auto px-6 pt-4 pb-8">{typeof children === 'function' ? children(close) : children}</div>
    </OverlayPanel>
  );
}
