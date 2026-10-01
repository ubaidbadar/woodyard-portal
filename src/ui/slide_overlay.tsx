import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { OverlayProps } from '../hoc/withOverlay';

interface SlideOverlayProps extends Pick<OverlayProps, 'state' | 'close'> {
  /** Edge the panel slides in from. */
  from: 'right' | 'bottom';
  containerClassName: string;
  panelClassName: string;
  onExitComplete?: () => void;
  'aria-labelledby'?: string;
  children: ReactNode;
}

/** Animated backdrop + sliding dialog panel shared by Drawer and BottomSheet. */
export default function SlideOverlay({
  state,
  close,
  from,
  containerClassName,
  panelClassName,
  onExitComplete,
  children,
  ...dialogProps
}: SlideOverlayProps) {
  const prefersReducedMotion = useReducedMotion();

  const axis = from === 'right' ? 'x' : 'y';
  const hidden = { [axis]: prefersReducedMotion ? 0 : '100%' };
  const shown = { [axis]: 0 };

  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {state === 'active' && (
        <motion.div
          key="slide-overlay"
          className={`fixed inset-0 z-50 flex ${containerClassName}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={close} aria-hidden="true" />
          <motion.div
            className={`relative ${panelClassName}`}
            initial={hidden}
            animate={shown}
            exit={hidden}
            transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            {...dialogProps}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
