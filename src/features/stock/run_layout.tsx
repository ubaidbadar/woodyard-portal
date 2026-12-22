import type { ReactNode } from 'react';
import { useLanguage } from '../../i18n/language';
import { Notice } from '../shared/parts';

interface RunLayoutProps {
  /** Phone save bar: a word and the running total. */
  total: { label: string; value: string; tone?: 'good' | 'bad' };
  action: ReactNode;
  busy: boolean;
  error?: string;
  onSubmit: () => void;
  /** Any change in the form, also inside its pop-ups. */
  onEdit: () => void;
  summary: ReactNode;
  children: ReactNode;
}

/** Stock in and Send truck: the form on the left with a live summary beside it; on a phone the total stays at the bottom. */
export default function RunLayout({ total, action, busy, error, onSubmit, onEdit, summary, children }: RunLayoutProps) {
  const { t } = useLanguage();
  const button = <button data-save className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>{action}</button>;
  return <form noValidate onInput={onEdit} onClick={(event) => { if (!(event.target as HTMLElement).closest('[data-save]')) onEdit(); }}
    className="grid items-start gap-4 desk:grid-cols-[1fr_22rem]" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
    onKeyDown={(event) => {
      if (event.key !== 'Enter' || (event.target as HTMLElement).tagName !== 'INPUT') return;
      // Enter in a number box must not save half a form; Ctrl + Enter does.
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) onSubmit();
    }}>
    <div className="min-w-0 space-y-4">{children}</div>
    <div className="space-y-4 desk:sticky desk:top-6">
      {summary}
      {error && <Notice tone="bad">{error}</Notice>}
      <div className="hidden tab:block">{button}</div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-4 rounded-t-card bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sheet tab:hidden">
      <div className="min-w-0 flex-1"><p className="text-xs text-muted">{t(total.label)}</p><p className={`amount text-start text-lg font-extrabold ${total.tone ?? 'text-ink'}`}>{total.value}</p></div>
      <div className="w-40">{button}</div>
    </div>
  </form>;
}
