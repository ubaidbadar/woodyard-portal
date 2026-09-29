import type { ReactNode } from 'react';
import { ModalPanel } from './Modal';
import Button from './Button';

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmText?: string;
  cancelText?: string;
  isConfirming?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isConfirming = false,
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
          <Button variant="primary" onClick={onConfirm} disabled={isConfirming}>
            {isConfirming ? 'Processing...' : confirmText}
          </Button>
        </>
      }
    >
      <div className="text-sm text-text">{description}</div>
    </ModalPanel>
  );
}
