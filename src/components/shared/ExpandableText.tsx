import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

export interface ExpandableTextProps {
  text: string;
  maxLines?: number;
  enabled?: boolean;
  className?: string;
  buttonClassName?: string;
  collapsedButtonBackgroundClassName?: string;
  expandLabel?: string;
  collapseLabel?: string;
}

function ExpandableTextContent({
  text,
  maxLines = 4,
  enabled = true,
  className = '',
  buttonClassName = '',
  collapsedButtonBackgroundClassName = 'bg-white',
  expandLabel = 'See more',
  collapseLabel = 'See less',
}: ExpandableTextProps) {
  const contentId = useId();
  const contentRef = useRef<HTMLParagraphElement>(null);
  const [isExpanded, setIsExpanded] = useState<boolean | null>(null);
  const lineLimit = Number.isFinite(maxLines) ? Math.max(1, Math.floor(maxLines)) : 4;

  useLayoutEffect(() => {
    if (!enabled) {
      setIsExpanded(null);
      return;
    }

    const element = contentRef.current;
    if (!element || isExpanded === true) return;

    const measureOverflow = () => {
      // A one-pixel tolerance avoids false positives from fractional layout values.
      const hasOverflow = element.scrollHeight > element.clientHeight + 1;
      setIsExpanded(hasOverflow ? false : null);
    };

    measureOverflow();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureOverflow);
      return () => window.removeEventListener('resize', measureOverflow);
    }

    const observer = new ResizeObserver(measureOverflow);
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled, isExpanded, lineLimit]);

  const collapsedStyles: CSSProperties | undefined = enabled && isExpanded !== true
    ? {
      display: '-webkit-box',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: lineLimit,
      overflow: 'hidden',
    }
    : undefined;

  return (
    <div className="relative">
      <p id={contentId} ref={contentRef} className={className} style={collapsedStyles}>
        {text}
      </p>
      {enabled && isExpanded !== null && (
        <button
          type="button"
          aria-controls={contentId}
          aria-expanded={isExpanded === true}
          onClick={(event) => {
            event.stopPropagation();
            setIsExpanded(expanded => expanded === false);
          }}
          className={`text-sm font-semibold text-muted transition-colors cursor-pointer hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 ${isExpanded
              ? 'ml-auto mt-1 block'
              : `absolute bottom-0 right-0 pl-2 ${collapsedButtonBackgroundClassName}`
            } ${buttonClassName}`}
        >
          {isExpanded ? collapseLabel : expandLabel}
        </button>
      )}
    </div>
  );
}

export default function ExpandableText(props: ExpandableTextProps) {
  // Remounting on text changes guarantees expansion state never leaks between posts.
  return <ExpandableTextContent key={props.text} {...props} />;
}
