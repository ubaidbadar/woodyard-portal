import { useState, useCallback } from 'react';

export interface SegmentedControlProps {
  options: string[];
  value?: string;
  defaultSelected?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}

export default function SegmentedControl({
  options,
  value: controlledValue,
  defaultSelected,
  defaultValue,
  onChange,
  className = '',
}: SegmentedControlProps) {
  const isControlled = controlledValue !== undefined;
  const [internalSelected, setInternalSelected] = useState(
    defaultSelected || defaultValue || options[0] || '',
  );

  const selected = isControlled ? controlledValue : internalSelected;

  const rawIndex = options.indexOf(selected);
  const activeIndex = rawIndex >= 0 ? rawIndex : 0;
  const optionCount = Math.max(1, options.length);

  const handleSelect = useCallback(
    (option: string) => {
      if (!isControlled) {
        setInternalSelected(option);
      }
      onChange?.(option);
    },
    [isControlled, onChange],
  );

  if (options.length === 0) {
    return null;
  }

  return (
    <div
      role="tablist"
      className={`p-1 bg-border/40 rounded-full inline-flex ${className}`}
    >
      <div className="relative flex w-full">
        {/* Sliding background */}
        <div
          aria-hidden="true"
          className="absolute top-0 bottom-0 bg-card rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] border border-border/50 pointer-events-none"
          style={{
            width: `${100 / optionCount}%`,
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
              onClick={() => handleSelect(option)}
              className={`relative z-10 flex-1 px-4 py-1.5 text-sm font-medium transition-colors rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold cursor-pointer ${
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
