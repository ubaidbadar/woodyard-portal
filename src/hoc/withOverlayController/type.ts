import type { ReactNode } from 'react';

export interface OverlayVisibilityProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface OverlayControls {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

export type OverlayContent =
  | ReactNode
  | ((controls: OverlayControls) => ReactNode);

interface OverlayControllerBaseProps {
  component: (controls: OverlayControls) => ReactNode;
  initiallyOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

type OverlayControllerChildren<PanelProps> =
  PanelProps extends { children: ReactNode }
    ? { children: OverlayContent }
    : PanelProps extends { children?: ReactNode }
      ? { children?: OverlayContent }
      : object;

export type OverlayControllerProps<
  PanelProps extends OverlayVisibilityProps,
> = Omit<PanelProps, keyof OverlayVisibilityProps | 'children'>
  & OverlayControllerBaseProps
  & OverlayControllerChildren<PanelProps>;
