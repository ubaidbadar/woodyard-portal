import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { BottomSheetProps } from './type';

export default function BottomSheetPanel({
  isOpen,
  onClose,
  children,
}: BottomSheetProps) {
  const prefersReducedMotion = useReducedMotion();

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="bottom-sheet"
          className="fixed inset-0 z-50 flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            className="relative flex max-h-[85vh] w-full flex-col overflow-hidden rounded-t-3xl bg-card shadow-[0_-8px_30px_rgb(0,0,0,0.12)]"
            initial={{ y: prefersReducedMotion ? 0 : '100%' }}
            animate={{ y: 0 }}
            exit={{ y: prefersReducedMotion ? 0 : '100%' }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.3,
              ease: [0.22, 1, 0.36, 1],
            }}
            role="dialog"
            aria-modal="true"
          >
            <div className="mx-auto mt-3 mb-1 h-1.5 w-12 shrink-0 rounded-full bg-border" />
            <div className="overflow-y-auto px-6 pt-4 pb-8">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
