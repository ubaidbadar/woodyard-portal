import type { ReactNode } from 'react';
import type { ButtonProps } from '../Button';
import type {
  OverlayControllerProps,
  OverlayControls,
} from '../../../hoc/withOverlayController';

export interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: ReactNode;
  confirmText?: string;
  confirmVariant?: ButtonProps['variant'];
  cancelText?: string;
  isConfirming?: boolean;
}

export type AlertModalPanelProps = AlertModalProps;

export type AlertModalControls = OverlayControls;
export type AlertModalControllerProps = OverlayControllerProps<AlertModalProps>;
