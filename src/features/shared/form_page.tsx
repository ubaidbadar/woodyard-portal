import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import Page from './page';
import { Notice, Panel } from './parts';

interface FormPageProps {
  title: string;
  subtitle?: string;
  back?: string | true;
  note?: string;
  action?: string;
  busy: boolean;
  error?: string;
  onSubmit: () => void;
  /** Any change in the form, also inside its pop-ups. */
  onEdit: () => void;
  children: ReactNode;
}

/** A short form in one card: fields, the mistake if there is one, then a note and Save. Ctrl + Enter saves. */
export default function FormPage({ title, subtitle, back = true, note, action = 'Save', busy, error, onSubmit, onEdit, children }: FormPageProps) {
  const { t } = useLanguage();
  return <Page title={title} subtitle={subtitle} back={back} plain>
    <form className="max-w-2xl" noValidate onInput={onEdit} onClick={(event) => { if (!(event.target as HTMLElement).closest('[data-save]')) onEdit(); }}
      onSubmit={(event) => { event.preventDefault(); onSubmit(); }}
      onKeyDown={(event) => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); onSubmit(); } }}>
      <Panel>
        <div className="space-y-5">
          {children}
          {error && <Notice tone="bad">{error}</Notice>}
          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <span className="text-sm text-muted">{note && t(note)}</span>
            <button data-save className="btn btn-primary min-w-32" disabled={busy} aria-busy={busy}><Check aria-hidden="true" />{t(action)}</button>
          </div>
        </div>
      </Panel>
    </form>
  </Page>;
}
