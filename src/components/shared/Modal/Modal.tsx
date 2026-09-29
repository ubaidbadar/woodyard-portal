import { useId } from 'react';
import { X } from 'lucide-react';
import Card from '../Card';
import IconButton from '../IconButton';
import Portal from '../../../hoc/portal';
import type { ModalProps } from './type';

export default function ModalPanel({
  isOpen,
  onClose,
  title,
  children,
  footer,
  className = '',
}: ModalProps) {
  const generatedId = useId();
  const titleId = title ? `modal-title-${generatedId}` : undefined;

  if (!isOpen) return null;

  return (
    <Portal
      onClose={onClose}
      className="items-center justify-center p-4 sm:p-6"
    >
      <Card
        className={`relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col shadow-lg ${className}`}
        padding="none"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-6 py-4">
          {title && (
            <h2 id={titleId} className="m-0 font-serif text-xl text-ink">
              {title}
            </h2>
          )}
          <IconButton
            icon={X}
            onClick={onClose}
            aria-label="Close modal"
            className="-mr-2"
          />
        </div>

        <div className="overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex shrink-0 justify-end gap-3 rounded-b-2xl border-t border-border bg-card px-6 py-4">
            {footer}
          </div>
        )}
      </Card>
    </Portal>
  );
}
