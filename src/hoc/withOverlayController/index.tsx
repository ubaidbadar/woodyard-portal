import {
  createElement,
  useCallback,
  useMemo,
  useState,
  type ComponentType,
} from 'react';
import { useOverlay } from '../../hooks/useOverlay';
import type {
  OverlayContent,
  OverlayControllerProps,
  OverlayControls,
  OverlayVisibilityProps,
} from './type';

export function withOverlayLifecycle<PanelProps extends OverlayVisibilityProps>(
  Panel: ComponentType<PanelProps>,
) {
  function OverlayPanel(props: PanelProps) {
    const { mounted } = useOverlay(props.isOpen, props.onClose);

    if (!mounted) return null;

    return createElement(Panel, props);
  }

  OverlayPanel.displayName = `withOverlayLifecycle(${Panel.displayName ?? Panel.name ?? 'Panel'})`;

  return OverlayPanel;
}

export default function withOverlayController<
  PanelProps extends OverlayVisibilityProps,
>(
  Panel: ComponentType<PanelProps>,
  mapPanelProps?: (
    props: PanelProps,
    controls: OverlayControls,
  ) => PanelProps,
) {
  const ManagedPanel = withOverlayLifecycle(Panel);

  function OverlayController(props: OverlayControllerProps<PanelProps>) {
    const {
      component,
      initiallyOpen = false,
      onOpenChange,
      ...restProps
    } = props;

    const children = (props as { children?: OverlayContent }).children;
    const [isOpen, setIsOpen] = useState(initiallyOpen);

    const open = useCallback(() => {
      setIsOpen(true);
      onOpenChange?.(true);
    }, [onOpenChange]);

    const close = useCallback(() => {
      setIsOpen(false);
      onOpenChange?.(false);
    }, [onOpenChange]);

    const toggle = useCallback(() => {
      setIsOpen((prev) => {
        const next = !prev;
        onOpenChange?.(next);
        return next;
      });
    }, [onOpenChange]);

    const controls = useMemo<OverlayControls>(
      () => ({ isOpen, open, close, toggle }),
      [close, isOpen, open, toggle],
    );

    const resolvedChildren =
      typeof children === 'function' ? children(controls) : children;

    const panelProps = {
      ...restProps,
      isOpen,
      onClose: close,
      children: resolvedChildren,
    } as unknown as PanelProps;

    const resolvedPanelProps = mapPanelProps
      ? mapPanelProps(panelProps, controls)
      : panelProps;

    return (
      <>
        {component(controls)}
        {createElement(ManagedPanel, resolvedPanelProps)}
      </>
    );
  }

  OverlayController.displayName = `withOverlayController(${Panel.displayName ?? Panel.name ?? 'Panel'})`;
  OverlayController.Panel = ManagedPanel;

  return OverlayController;
}

export type {
  OverlayContent,
  OverlayControllerProps,
  OverlayControls,
  OverlayVisibilityProps,
} from './type';
