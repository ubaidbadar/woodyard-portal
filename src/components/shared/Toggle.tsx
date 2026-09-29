import type { InputHTMLAttributes, Ref } from 'react';
import { focusRingClasses } from '../../utils/styles';

export interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Toggle({ className = '', label, disabled, ref, ...props }: ToggleProps) {
  return (
    <label className={`inline-flex items-center cursor-pointer ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
      <div className="relative">
        <input
          type="checkbox"
          className="sr-only peer"
          disabled={disabled}
          ref={ref}
          {...props}
        />
        {/* Track */}
        <div className={`w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-muted after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gold ${focusRingClasses}`}></div>
      </div>
      {label && <span className="ml-3 text-sm font-medium text-ink">{label}</span>}
    </label>
  );
}
