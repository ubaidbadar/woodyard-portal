import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { BottomBar } from '../shared/form_layout';
import LogOutButton from '../shared/log_out_button';

const STEPS = 3;

interface SetupFrameProps {
  step: number;
  /** The first line: words, or the business's logo and name once it has them. */
  top: ReactNode;
  title: string;
  hint?: string;
  back?: () => void;
  /** Beside "Log out". */
  skip?: ReactNode;
  /** The one button at the bottom. */
  button: ReactNode;
  children: ReactNode;
}

/** A page of the first-time setup, laid out as in the phone app: the name, the steps, the question, and one button at the bottom. */
export default function SetupFrame({ step, top, title, hint, back, skip, button, children }: SetupFrameProps) {
  const { t } = useLanguage();
  return <main className="pane-page pb-32">
    <header className="-me-3 flex min-h-15 items-center gap-1">
      {back && <button type="button" className="btn btn-icon -ms-3 shrink-0 text-ink" aria-label={t('Back')} onClick={back}><ChevronLeft aria-hidden="true" className="flip" /></button>}
      <div className="flex min-w-0 flex-1 items-center gap-2 text-ink">{top}</div>
      {skip}<LogOutButton />
    </header>
    <div className="grid grid-flow-col auto-cols-fr gap-1.5 pt-3 pb-2" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.25 rounded-pill ${i < step ? 'bg-action' : 'bg-border'}`} />)}</div>
    <div className="flex items-end justify-between gap-3"><h1 className="min-w-0 text-[1.0625rem] leading-tight font-bold tracking-tight rtl:leading-relaxed">{title}</h1><p className="shrink-0 text-[0.8125rem] text-muted">{t(`Step ${step} of ${STEPS}`)}</p></div>
    <div className="space-y-4 pt-4">{hint && <p className="text-sm text-muted">{hint}</p>}{children}</div>
    <BottomBar>{button}</BottomBar>
  </main>;
}
