import { ChevronDown, type LucideIcon } from 'lucide-react';
import { FieldShell, useFieldControl } from '../../ui/field';
import { formInputBaseClasses } from '../../utils/styles';

interface ChooseBoxProps {
  label: string;
  /** Without a label above it, only a screen reader hears the label. */
  bare?: boolean;
  /** What is chosen, or '' for the placeholder. */
  text: string;
  placeholder?: string;
  icon?: LucideIcon;
  required?: boolean;
  error?: string;
  className?: string;
  onClick: () => void;
}

/** Looks like the other boxes of a form, shows what is chosen and opens a list. */
export default function ChooseBox({ label, bare, text, placeholder = '', icon: Icon, required, error, className = '', onClick }: ChooseBoxProps) {
  const { errorId, controlProps } = useFieldControl(undefined, error);
  return <FieldShell controlId={controlProps.id} errorId={errorId} label={bare ? undefined : label} required={required} error={error}>
    <button type="button" {...controlProps} aria-label={`${label}: ${text || placeholder}`} onClick={onClick} className={`${formInputBaseClasses} choose-box flex h-12 cursor-pointer items-center gap-1 pe-2.5! text-start ${className}`}>
      {Icon && <Icon aria-hidden="true" className="me-1.5 shrink-0 text-muted" />}
      <bdi className={`min-w-0 flex-1 truncate ${text ? '' : 'text-subtle'}`}>{text || placeholder}</bdi>
      <ChevronDown aria-hidden="true" className="shrink-0 text-muted" />
    </button>
  </FieldShell>;
}
