import type { ReactNode } from 'react';
import type { OverlayProps } from '../../hoc/withOverlay';
import SlideOverlay from '../slide_overlay';

export interface BottomSheetProps extends OverlayProps {
  /** Content, or a function of `close` for content that dismisses the sheet. */
  children: ReactNode | ((close: () => void) => ReactNode);
}

export default function BottomSheet({ state, close, children }: BottomSheetProps) {
  return (
    <SlideOverlay
      state={state}
      close={close}
      from="bottom"
      containerClassName="flex-col justify-end"
      panelClassName="flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-card shadow-[0_-8px_30px_rgb(0,0,0,0.12)]"
    >
      <div className="mx-auto mt-3 mb-1 h-1.5 w-12 shrink-0 rounded-full bg-border" />
      <div className="overflow-y-auto px-6 pt-4 pb-8">{typeof children === 'function' ? children(close) : children}</div>
    </SlideOverlay>
  );
}

