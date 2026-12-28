import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';

/** What is not needed every day, behind one row: `filled` says what is in it, `empty` what could be. A mistake inside shows on it too. */
export default function MoreDetails({ filled = [], empty = '', error, children }: { filled?: (string | false)[]; empty?: string; error?: string; children: ReactNode }) {
  const { t } = useLanguage();
  const words = error ?? (filled.filter(Boolean).join(' · ') || empty);
  return <Card padding="none"><details className="disclosure group">
    <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 -outline-offset-2 [&::-webkit-details-marker]:hidden">
      <span><span className="block font-semibold text-ink">{t('More details')}</span>{words && <span className={`sub ${error ? 'text-debit' : ''}`}>{words}</span>}</span>
      <ChevronDown aria-hidden="true" className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180" />
    </summary>
    <div className="space-y-3.5 px-4 pt-2.5 pb-4">{children}</div>
  </details></Card>;
}
