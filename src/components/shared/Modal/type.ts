import type { ReactNode } from 'react';
import type {
  OverlayControllerProps,
  OverlayControls,
} from '../../../hoc/withOverlayController';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

export type ModalPanelProps = ModalProps;

export type ModalControls = OverlayControls;
export type ModalControllerProps = OverlayControllerProps<ModalProps>;
