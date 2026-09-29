import type { ReactNode } from 'react';
import { ModalPanel } from './Modal';
import Button, { type ButtonProps } from './Button';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmText?: string;
  confirmVariant?: ButtonProps['variant'];
  cancelText?: string;
  isConfirming?: boolean;
  confirmingText?: string;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  confirmVariant = 'primary',
  cancelText = 'Cancel',
  isConfirming = false,
  confirmingText = 'Processing...',
}: ConfirmModalProps) {
  return (
    <ModalPanel
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isConfirming}>
            {cancelText}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={onConfirm}
            disabled={isConfirming}
            loading={isConfirming}
          >
            {isConfirming ? confirmingText : confirmText}
          </Button>
        </>
      }
    >
      <div className="text-sm text-text">{description}</div>
    </ModalPanel>
  );
}
