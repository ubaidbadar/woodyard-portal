import { useControllableState } from '../hooks/useControllableState';

export interface SegmentedControlProps {
  options: string[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export default function SegmentedControl({
  options,
  value,
  defaultValue,
  onChange,
  className = '',
}: SegmentedControlProps) {
  const [selected, setSelected] = useControllableState(value, defaultValue || options[0] || '', onChange);

  if (options.length === 0) return null;

  const activeIndex = Math.max(0, options.indexOf(selected));

  return (
    <div role="tablist" className={`p-1 bg-border/40 rounded-pill inline-flex ${className}`}>
      <div className="relative grid w-full grid-flow-col auto-cols-fr">
        {/* Sliding background */}
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 bg-surface rounded-pill shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] border border-border/50 pointer-events-none"
          style={{
            width: `${100 / options.length}%`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />

        {options.map((option) => {
          const isActive = option === selected;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelected(option)}
              className={`relative z-10 px-4 py-1.5 text-sm font-medium transition-colors rounded-pill focus:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer ${
                isActive ? 'text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
