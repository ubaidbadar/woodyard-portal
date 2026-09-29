import type { HTMLAttributes, ReactNode } from 'react';
import type {
  OverlayControllerProps,
  OverlayControls,
} from '../../../hoc/withOverlayController';

export type DrawerWidth = 'sm' | 'md' | 'lg' | 'xl';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: DrawerWidth;
  onExitComplete?: () => void;
}

export type DrawerPanelProps = DrawerProps;

export interface DrawerFooterProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export type DrawerControls = OverlayControls;
export type DrawerControllerProps = OverlayControllerProps<DrawerProps>;
