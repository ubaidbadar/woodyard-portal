interface SplitBarProps {
  /** The look of each part and its size; an empty part is left out. */
  parts: [look: string, size: number][];
  className?: string;
}

/** One bar divided by size, such as what is yours and what is shared. The words beside it say the same. */
export default function SplitBar({ parts, className = 'bg-soft' }: SplitBarProps) {
  return <div className={`flex h-2.5 gap-[3px] overflow-hidden rounded-pill ${className}`} aria-hidden="true">
    {parts.filter(([, size]) => size > 0).map(([look, size], i) => <span key={i} className={look} style={{ flex: `${size} 0 0` }} />)}
  </div>;
}

/** The dot before a word that says which part of the bar it is. */
export const Dot = ({ look }: { look: string }) => <span aria-hidden="true" className={`me-1.5 inline-block size-2 rounded-full ${look}`} />;
