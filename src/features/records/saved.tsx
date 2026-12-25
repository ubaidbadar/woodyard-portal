import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { toEntry } from '../../data/read';
import useBack from '../../hooks/useBack';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Panel } from '../shared/parts';
import { useEntryWords, useWorkspace } from '../workspace/workspace';
import CancelEntry from './cancel_entry';
import ShareEntry from './share_entry';

interface SavedProps {
  title: string;
  text: string;
  /** What was saved, for its receipt and "Cancel this entry". */
  entryId: string;
  /** Lines with the numbers. */
  children: ReactNode;
  /** What usually comes next, such as "Add another payment". */
  again?: string;
  onAgain?: () => void;
}

/** After any entry: what was saved, its receipt for the person's WhatsApp, and Done, which returns to where the entry was started. */
export default function Saved({ title, text, entryId, children, again, onAgain }: SavedProps) {
  const { t } = useLanguage();
  const done = useBack('/');
  const { base, can } = useWorkspace();
  const words = useEntryWords();
  const saved = useDocument(`${base}/entries/${entryId}`, toEntry).data;
  const entry = saved && words(saved);
  return <Page title={title} back="/">
    <div className="space-y-2.5 py-4 text-center" role="status">
      <span className="icon-tile mx-auto size-24 text-5xl good"><Check aria-hidden="true" /></span>
      <h2 className="text-[1.75rem] font-extrabold">{t('Saved')}</h2>
      <p className="mx-auto max-w-72 text-[0.9375rem] text-muted">{text}</p>
    </div>
    <Panel><div className="space-y-2.5">{children}</div></Panel>
    <div className="space-y-2.5 pt-2">
      <button type="button" className="btn btn-primary btn-large" onClick={done}>{t('Done')}</button>
      {again && <button type="button" className="btn btn-outline btn-large" onClick={onAgain}>{again}</button>}
    </div>
    {entry && <div className="flex flex-wrap items-start justify-between gap-x-4 px-2 text-sm">
      {can('EditOld') ? <CancelEntry entry={entry} onDone={done} component={({ open }) => <button type="button" className="min-h-11 cursor-pointer font-bold bad" onClick={open}>{t('Cancel this entry')}</button>} /> : <span />}
      <ShareEntry entry={entry} />
    </div>}
  </Page>;
}
