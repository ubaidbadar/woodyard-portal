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
    } = props;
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
      if (isOpen) close();
      else open();
    }, [close, isOpen, open]);

    const controls = useMemo<OverlayControls>(
      () => ({ isOpen, open, close, toggle }),
      [close, isOpen, open, toggle],
    );

    const panelProps: Record<string, unknown> = {
      ...props,
      isOpen,
      onClose: close,
    };
    const content = panelProps.children as OverlayContent | undefined;

    delete panelProps.component;
    delete panelProps.initiallyOpen;
    delete panelProps.onOpenChange;

    if (typeof content === 'function') {
      panelProps.children = content(controls);
    }

    const resolvedPanelProps = mapPanelProps
      ? mapPanelProps(panelProps as unknown as PanelProps, controls)
      : panelProps as unknown as PanelProps;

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
