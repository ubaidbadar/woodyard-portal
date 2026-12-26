import { ChevronDown } from 'lucide-react';
import { DropdownMenu, type DropdownMenuItem, type DropdownMenuProps } from '../../ui';
import { pickTextClasses } from '../../utils/styles';

/** The items of a choice, with a check mark at the chosen one. */
export const choices = <T extends string>(options: readonly (readonly [T, string])[], value: T, onChange: (value: T) => void): DropdownMenuItem[] =>
  options.map(([key, label]) => ({ label, chosen: key === value, onClick: () => onChange(key) }));

interface PickMenuProps<T extends string> extends Pick<DropdownMenuProps, 'label' | 'align'> {
  /** [value, words] pairs. */
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** The chosen one of a few words, such as Cash or Bank; a press opens the others under it. */
export default function PickMenu<T extends string>({ label, align, options, value, onChange, className = '' }: PickMenuProps<T>) {
  const words = options.find(([key]) => key === value)?.[1] ?? label;
  return <DropdownMenu label={label} align={align} items={choices(options, value, onChange)} trigger={(props) => <button type="button" className={`${pickTextClasses} ${className}`} aria-label={`${label}: ${words}`} {...props}>
    <span className="max-w-26 truncate">{words}</span><ChevronDown aria-hidden="true" className="text-muted" />
  </button>} />;
}
