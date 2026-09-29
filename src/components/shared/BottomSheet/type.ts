import type { ReactNode } from 'react';
import type {
  OverlayControllerProps,
  OverlayControls,
} from '../../../hoc/withOverlayController';

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

export type BottomSheetPanelProps = BottomSheetProps;

export type BottomSheetControls = OverlayControls;
export type BottomSheetControllerProps = OverlayControllerProps<BottomSheetProps>;
