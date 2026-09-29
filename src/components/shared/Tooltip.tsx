import { useState, useRef, useLayoutEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

export interface TooltipProps {
  content: string | ReactNode;
  children: ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}

export default function Tooltip({
  content,
  children,
  position = 'top',
  delay = 200
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutRef = useRef<number | undefined>(undefined);

  const showTooltip = () => {
    timeoutRef.current = window.setTimeout(() => setIsVisible(true), delay);
  };

  const hideTooltip = () => {
    clearTimeout(timeoutRef.current);
    setIsVisible(false);
    setCoords(null);
  };

  useLayoutEffect(() => {
    if (isVisible && triggerRef.current && tooltipRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();

      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

      let newTop = 0;
      let newLeft = 0;
      const gap = 8; // Distance from trigger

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
    }
  }, [isVisible, position]);

  return (
    <div
      className="inline-block"
      ref={triggerRef}
      onMouseEnter={showTooltip}
      onMouseLeave={hideTooltip}
      onFocus={showTooltip}
      onBlur={hideTooltip}
    >
      {children}

      {isVisible && typeof document !== 'undefined' && createPortal(
        <div
          ref={tooltipRef}
          style={{
            top: coords?.top ?? -9999,
            left: coords?.left ?? -9999,
            visibility: coords ? 'visible' : 'hidden'
          }}
          className={`absolute z-[100] px-2.5 py-1.5 text-xs font-medium text-cream bg-ink rounded-lg shadow-sm whitespace-nowrap ${coords ? 'animate-in fade-in zoom-in-95 duration-150' : ''} pointer-events-none`}
          role="tooltip"
        >
          {content}
        </div>,
        document.body
      )}
    </div>
  );
}
