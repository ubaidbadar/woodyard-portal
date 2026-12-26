import type { ReactNode } from 'react';
import { rs } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import { NumberField } from '../shared/fields';

interface RateFormProps {
  name: string;
  /** What they usually pay or charge. */
  usual: number | null;
  value: string;
  onText: (text: string) => void;
  error?: string;
  autoFocus?: boolean;
  /** Anything written takes the last mistake away. */
  onInput: () => void;
  onDone: () => void;
  children?: ReactNode;
}

/** Whose rate it is, the rate, and "Done". Not a <form>: it opens inside the form of a stock in or a truck. */
export default function RateForm({ name, usual, value, onText, error, autoFocus, onInput, onDone, children }: RateFormProps) {
  const { t } = useLanguage();
  return <div className="space-y-4" onInput={onInput}>
    <p className="font-bold text-ink"><bdi>{name}</bdi></p>
    <NumberField label={t('Rate per munn')} placeholder="Rs 0" value={value} onText={onText} error={error} autoFocus={autoFocus}
      hint={usual ? `${t('Usual rate')} ${rs(usual)}. ${t('A new rate is kept for next time.')}` : undefined} />
    {children}
    <button type="button" className="btn btn-primary w-full" onClick={onDone}>{t('Done')}</button>
  </div>;
}
