import { Check } from 'lucide-react';
import { ChoiceField, type ChoiceFieldProps } from './field';

export type CheckboxProps = ChoiceFieldProps;

export default function Checkbox(props: CheckboxProps) {
  return (
    <ChoiceField
      type="checkbox"
      inputClassName="peer size-5 appearance-none rounded-chip border border-border bg-surface checked:border-action checked:bg-action transition cursor-pointer disabled:opacity-(--opacity-disabled) disabled:cursor-not-allowed"
      indicator={
        <Check
          aria-hidden="true"
          className="absolute size-[0.875em] text-on-accent pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
        />
      }
      {...props}
    />
  );
}
