import { ChoiceField, type ChoiceFieldProps } from './field';

export interface RadioProps extends ChoiceFieldProps {
  label?: string;
}

export default function Radio(props: RadioProps) {
  return (
    <ChoiceField
      type="radio"
      inputClassName="peer h-5 w-5 appearance-none rounded-full border border-border bg-card checked:border-gold focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 focus:ring-offset-card transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      indicator={
        <span
          aria-hidden="true"
          className="absolute w-2.5 h-2.5 rounded-full bg-gold pointer-events-none opacity-0 peer-checked:opacity-100 transition-transform scale-50 peer-checked:scale-100"
        />
      }
      {...props}
    />
  );
}
