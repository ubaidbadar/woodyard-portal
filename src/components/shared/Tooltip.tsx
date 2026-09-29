import { useState, useRef, useLayoutEffect, useEffect, useCallback, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface TooltipProps {
  content: string | ReactNode;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  className?: string;
}

export default function Tooltip({
  content,
  children,
  position = 'top',
  delay = 200,
  className = '',
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  const clearPendingTimeout = useCallback(() => {
    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
  }, []);

  const showTooltip = useCallback(() => {
    clearPendingTimeout();
    timeoutRef.current = window.setTimeout(() => {
      setIsVisible(true);
    }, delay);
  }, [clearPendingTimeout, delay]);

  const hideTooltip = useCallback(() => {
    clearPendingTimeout();
    setIsVisible(false);
    setCoords(null);
  }, [clearPendingTimeout]);

  useEffect(() => {
    return () => {
      clearPendingTimeout();
    };
  }, [clearPendingTimeout]);

  const updateCoordinates = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;

    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = tooltipRef.current.getBoundingClientRect();

    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

    let newTop = 0;
    let newLeft = 0;
    const gap = 8;

    switch (position) {
      case 'top':
        newTop = triggerRect.top + scrollTop - tooltipRect.height - gap;
        newLeft = triggerRect.left + scrollLeft + (triggerRect.width - tooltipRect.width) / 2;
        break;
      case 'bottom':
        newTop = triggerRect.bottom + scrollTop + gap;
        newLeft = triggerRect.left + scrollLeft + (triggerRect.width - tooltipRect.width) / 2;
        break;
      case 'left':
        newTop = triggerRect.top + scrollTop + (triggerRect.height - tooltipRect.height) / 2;
        newLeft = triggerRect.left + scrollLeft - tooltipRect.width - gap;
        break;
      case 'right':
        newTop = triggerRect.top + scrollTop + (triggerRect.height - tooltipRect.height) / 2;
        newLeft = triggerRect.right + scrollLeft + gap;
        break;
    }

    setCoords({ top: newTop, left: newLeft });
  }, [position]);

  useLayoutEffect(() => {
    if (!isVisible) return;

    updateCoordinates();

    const handleUpdate = () => updateCoordinates();
    window.addEventListener('resize', handleUpdate);
    window.addEventListener('scroll', handleUpdate, true);

    return () => {
      window.removeEventListener('resize', handleUpdate);
      window.removeEventListener('scroll', handleUpdate, true);
    };
  }, [isVisible, updateCoordinates]);

  return (
    <div
      className={`inline-block ${className}`}
      ref={triggerRef}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
    >
      {children}

      {isVisible &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={tooltipRef}
            style={{
              top: coords?.top ?? -9999,
              left: coords?.left ?? -9999,
              visibility: coords ? 'visible' : 'hidden',
            }}
            className={`absolute z-[100] px-2.5 py-1.5 text-xs font-medium text-cream bg-ink rounded-lg shadow-sm whitespace-nowrap ${
              coords ? 'animate-in fade-in zoom-in-95 duration-150' : ''
            } pointer-events-none`}
            role="tooltip"
          >
            {content}
          </div>,
          document.body,
        )}
    </div>
  );
}
