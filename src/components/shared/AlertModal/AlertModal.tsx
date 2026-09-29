import ModalContent from '../Modal/Modal';
import Button from '../Button';
import type { AlertModalProps } from './type';

export default function AlertModalPanel({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Delete',
  confirmVariant = 'danger',
  cancelText = 'Cancel',
  isConfirming = false,
}: AlertModalProps) {
  return (
    <ModalContent
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isConfirming}>
            {cancelText}
          </Button>
          <Button variant={confirmVariant} onClick={onConfirm} disabled={isConfirming}>
            {isConfirming ? 'Confirming...' : confirmText}
          </Button>
        </>
      }
    >
      <div className="text-sm text-text">{description}</div>
    </ModalContent>
  );
}
