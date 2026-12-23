import type { ReactNode } from 'react';
import useBack from '../../hooks/useBack';
import type { Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import type { DropdownMenuItem } from '../../ui';
import Page from './page';
import { Notice, Panel, type Tone } from './parts';

interface FormLayoutProps {
  title: string;
  subtitle?: string;
  back?: string | true;
  menu?: (DropdownMenuItem | false)[];
  /** From useSave: busy, the mistakes and what clears them. */
  form: Save;
  /** Boxes that show their own message; any other mistake shows above the button. */
  boxes?: string[];
  onSubmit: () => void;
  action: ReactNode;
  /** The lines of "Check before you save". Without them the card only says which boxes are needed. */
  summary?: ReactNode;
  summaryTitle?: string;
  /** Beside the button at the bottom of a phone: the number that matters, or what is needed. */
  bar: { label: string; value: string; tone?: Tone };
  /** Over the whole width, above the form. */
  top?: ReactNode;
  children: ReactNode;
}

/**
 * Every form of the app: the questions on the left and, beside them, what saving will do. On a phone that comes last,
 * and the button stays at the bottom of the screen. Ctrl + Enter saves.
 */
export default function FormLayout({ title, subtitle, back = true, menu, form, boxes = [], onSubmit, action, summary, summaryTitle = 'Check before you save', bar, top, children }: FormLayoutProps) {
  const { t } = useLanguage();
  const goBack = useBack(back);
  const { busy, mistakes, error, errorOf, clear } = form;
  const button = (className: string) => <button data-save className={`btn btn-primary ${className}`} disabled={busy || mistakes > 0} aria-busy={busy}>{action}</button>;
  const other = error && !boxes.some(errorOf) ? <Notice tone="bad">{error}</Notice> : null;
  return <Page title={title} subtitle={subtitle} back={back} plain menu={menu}>
    {mistakes > 0 && <Notice tone="bad" title={mistakes === 1 ? t('1 thing needs fixing') : `${mistakes} ${t('things need fixing')}`}>{t('Check the red fields below.')}</Notice>}
    {top}
    <form noValidate className="grid items-start gap-3.5 pb-4 tab:gap-4 desk:grid-cols-[minmax(0,1fr)_22.5rem]"
      onInput={clear} onClick={(event) => { if (!(event.target as HTMLElement).closest('[data-save]')) clear(); }}
      onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || (event.target as HTMLElement).tagName !== 'INPUT') return;
        // Enter in a box must not save half a form; Ctrl + Enter does.
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) onSubmit();
      }}>
      <div className="min-w-0 space-y-3.5 tab:space-y-4">{children}</div>
      <div className={`min-w-0 desk:sticky desk:top-6 ${summary ? '' : 'max-tab:hidden'}`}>
        <Panel title={summary ? t(summaryTitle) : undefined}>
          <div className="space-y-2.5">
            {summary ?? <p className="text-[0.8125rem] text-muted">{t('Fields marked * are needed.')}</p>}
            <div className="hidden space-y-2.5 pt-1 tab:block">
              {other}
              {mistakes > 0 && <p className="text-[0.8125rem] text-muted">{t('Fill the red fields.')}</p>}
              {button('btn-large')}
              <button type="button" className="btn btn-outline w-full" onClick={goBack}>{t('Cancel')}</button>
            </div>
          </div>
        </Panel>
      </div>
      <div className="tab:hidden">{other}</div>
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 rounded-t-card bg-surface px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] shadow-sheet tab:hidden">
        <div className="min-w-0"><p className="text-[0.8125rem] text-muted">{bar.label}</p><p className={`amount truncate text-start text-lg font-extrabold ${bar.tone ?? 'text-ink'}`}>{bar.value}</p></div>
        {button('min-h-13 shrink-0')}
      </div>
    </form>
  </Page>;
}

/** The number a summary leads to, with a line above it. */
export function Result({ label, value, tone }: { label: string; value: string; tone?: Tone }) {
  return <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3 text-lg font-bold text-ink"><span>{label}</span><span className={`amount font-extrabold ${tone ?? ''}`}>{value}</span></div>;
}
