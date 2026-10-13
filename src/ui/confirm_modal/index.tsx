import type { ReactNode } from 'react';
import type { OverlayControllerProps, OverlayProps } from '../../hoc/withOverlay';
import Modal from '../modal';

export interface ConfirmPanelProps extends OverlayProps {
  /** Called when the user confirms; the dialog closes right after. */
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmText?: string;
  /** Variant class of the confirm button: `btn-${confirmVariant}`. */
  confirmVariant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'premium';
  cancelText?: string;
  isConfirming?: boolean;
  confirmingText?: string;
}

export type ConfirmModalProps = OverlayControllerProps<ConfirmPanelProps>;

/** Presentational confirm dialog; `ConfirmModal` and `AlertModal` wrap it with `withOverlay`. */
export default function ConfirmPanel({
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  confirmVariant = 'primary',
  cancelText = 'Cancel',
  isConfirming = false,
  confirmingText = 'Processing...',
  ...overlay
}: ConfirmPanelProps) {
  return (
    <Modal
      {...overlay}
      title={title}
      footer={(close) => (
        <>
          <button type="button" className="btn btn-ghost" onClick={close} disabled={isConfirming}>
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant}`}
            onClick={() => {
              onConfirm();
              close();
            }}
            disabled={isConfirming}
            aria-busy={isConfirming}
          >
            {isConfirming ? confirmingText : confirmText}
          </button>
        </>
      )}
    >
      <div className="text-sm text-body">{description}</div>
    </Modal>
  );
}

