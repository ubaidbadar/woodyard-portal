import { useId, type InputHTMLAttributes, type Ref } from 'react';
import { focusRingClasses } from '../../utils/styles';

export interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  ref?: Ref<HTMLInputElement>;
}

export default function Toggle({
  className = '',
  label,
  disabled,
  id,
  ref,
  checked,
  defaultChecked,
  ...props
}: ToggleProps) {
  const generatedId = useId();
  const toggleId = id || generatedId;

  return (
    <label
      htmlFor={toggleId}
      className={`inline-flex items-center cursor-pointer ${
        disabled ? 'opacity-50 cursor-not-allowed' : ''
      } ${className}`}
    >
      <div className="relative">
        <input
          id={toggleId}
          type="checkbox"
          role="switch"
          aria-checked={checked ?? defaultChecked}
          className="sr-only peer"
          disabled={disabled}
          checked={checked}
          defaultChecked={defaultChecked}
          ref={ref}
          {...props}
        />
        {/* Track */}
        <div
          aria-hidden="true"
          className={`w-11 h-6 bg-border peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-muted after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gold ${focusRingClasses}`}
        />
      </div>
      {label && <span className="ml-3 text-sm font-medium text-ink select-none">{label}</span>}
    </label>
  );
}
