import type { ReactNode } from 'react';
import { ChevronUp } from 'lucide-react';
import type { Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal, type DropdownMenuItem } from '../../ui';
import Page from './page';
import { BottomBar } from './basics';
import { Notice, SaveButton, type Tone } from './parts';

interface FormLayoutProps {
  title: string;
  back?: string | true;
  menu?: (DropdownMenuItem | false)[];
  /** From useSave: busy, what is wrong and what clears it. */
  form: Save;
  onSubmit: () => void;
  action: ReactNode;
  /** Beside the button: the number that matters. */
  bar?: { label: string; value: string; tone?: Tone };
  /** How that number is made up; a tap on it shows these lines. */
  details?: ReactNode;
  detailsTitle?: string;
  /** Any other reason the button cannot be pressed yet. */
  off?: boolean;
  /** Just above the button, so it is seen wherever the page is scrolled to. */
  above?: ReactNode;
  /** The date and the warehouse, as words at the end of the top line. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Every form of the app: the questions, and one rounded bar at the bottom with the number that matters and the button. Ctrl + Enter saves. */
export default function FormLayout({ title, back = true, menu, form, onSubmit, action, bar, details, detailsTitle, off = false, above, actions, children }: FormLayoutProps) {
  const { t } = useLanguage();
  const { error, wrongNow, clear } = form;
  const wrong = wrongNow ? t(wrongNow) : error;
  const words = bar && <>
    <span className="block text-note text-muted">{bar.label}</span>
    <span className="flex items-center gap-1"><span className={`amount block truncate text-start text-lg font-extrabold ${bar.tone ?? 'text-ink'}`}>{bar.value}</span>{details && <ChevronUp aria-hidden="true" className="text-accent" />}</span>
  </>;
  return <Page title={title} back={back} menu={menu} actions={actions && <span className="me-3 flex items-center gap-4">{actions}</span>}>
    <form noValidate className="space-y-3.5"
      onInput={clear} onClick={(event) => { if (!(event.target as HTMLElement).closest('[data-save]')) clear(); }}
      onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || (event.target as HTMLElement).tagName !== 'INPUT') return;
        // Enter in a box must not save half a form; Ctrl + Enter does.
        event.preventDefault();
        if (event.ctrlKey || event.metaKey) onSubmit();
      }}>
      {children}
      <BottomBar>
        {above}
        {wrong && <Notice tone="bad" title={wrong} />}
        <div className="flex items-center gap-4">
          {bar && (details
            ? <Modal title={detailsTitle} component={({ open }) => <button type="button" className="max-w-1/2 min-w-0 cursor-pointer text-start" onClick={open}>{words}</button>}><div className="space-y-2.5">{details}</div></Modal>
            : <div className="max-w-1/2 min-w-0">{words}</div>)}
          <SaveButton form={form} data-save className="btn btn-primary min-h-13 min-w-0 flex-1" off={off}>{action}</SaveButton>
        </div>
      </BottomBar>
    </form>
  </Page>;
}

/** The number a summary leads to, with a line above it. */
export function Result({ label, value, tone }: { label: string; value: string; tone?: Tone }) {
  return <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-line pt-3 text-row font-bold text-ink"><span>{label}</span><span className={`amount text-lg font-extrabold ${tone ?? ''}`}>{value}</span></div>;
}
