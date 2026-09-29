import type { TextareaHTMLAttributes, Ref } from 'react';
import { formInputBaseClasses, formInputErrorClasses } from '../../utils/styles';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export default function Textarea({ className = '', error, ref, ...props }: TextareaProps) {
  const baseClasses = `${formInputBaseClasses} py-3 resize-y min-h-[100px]`;
  const errorClasses = error ? formInputErrorClasses : '';

  return (
    <div className="w-full">
      <textarea
        ref={ref}
        className={`${baseClasses} ${errorClasses} ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}
