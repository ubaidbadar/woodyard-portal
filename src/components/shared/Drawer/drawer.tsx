import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import IconButton from '../IconButton';
import type { DrawerFooterProps, DrawerProps } from './type';

const widthClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function DrawerFooter({
  children,
  className = '',
  ...props
}: DrawerFooterProps) {
  return (
    <div
      className={`flex shrink-0 justify-end gap-3 border-t border-border bg-card px-6 py-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default function Drawer({
  isOpen,
  onClose,
  title,
  children,
  footer,
  width = 'md',
  onExitComplete,
}: DrawerProps) {
  const prefersReducedMotion = useReducedMotion();

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {isOpen && (
        <motion.div
          key="drawer"
          className="fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: 'easeOut' }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-ink/30 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <motion.div
            className={`relative z-10 flex h-full w-full ${widthClasses[width]} flex-col bg-card shadow-lg`}
            initial={{ x: prefersReducedMotion ? 0 : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: prefersReducedMotion ? 0 : '100%' }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? 'drawer-title' : undefined}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0 bg-card">
              {title && (
                <h2 id="drawer-title" className="text-xl font-serif text-ink m-0">
                  {title}
                </h2>
              )}
              <IconButton
                icon={X}
                onClick={onClose}
                aria-label="Close drawer"
                className="-mr-2"
              />
            </div>

            <div className="p-6 overflow-y-auto flex-1 flex flex-col bg-cream/30">
              {children}
            </div>

            {footer && <DrawerFooter>{footer}</DrawerFooter>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
