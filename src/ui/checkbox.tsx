import { Check } from 'lucide-react';
import { ChoiceField, type ChoiceFieldProps } from './field';

export type CheckboxProps = ChoiceFieldProps;

export default function Checkbox(props: CheckboxProps) {
  return (
    <ChoiceField
      type="checkbox"
      inputClassName="peer h-5 w-5 appearance-none rounded border border-border bg-card checked:border-gold checked:bg-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      indicator={
        <Check
          size={14}
          aria-hidden="true"
          className="absolute text-card pointer-events-none opacity-0 peer-checked:opacity-100 transition-opacity"
        />
      }
      {...props}
    />
  );
}
