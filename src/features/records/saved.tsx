import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { toEntry } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Panel } from '../shared/parts';
import { useEntryWords, useWorkspace } from '../workspace/workspace';
import CancelEntry from './cancel_entry';

interface SavedProps {
  title: string;
  text: string;
  /** What was saved, for "Cancel this entry". */
  entryId: string;
  /** Lines with the numbers. */
  children: ReactNode;
  share: string;
  again: string;
  onAgain: () => void;
  onDone: () => void;
}

/** After a big entry: what was saved, and what usually comes next. */
export default function Saved({ title, text, entryId, children, share, again, onAgain, onDone }: SavedProps) {
  const { t } = useLanguage();
  const { base, can } = useWorkspace();
  const words = useEntryWords();
  const saved = useDocument(`${base}/entries/${entryId}`, toEntry).data;
  const entry = saved && words(saved);
  return <Page title={title} plain>
    <Panel>
      <div className="mx-auto max-w-120 space-y-5 py-4 tab:py-8">
        <div className="space-y-2 text-center" role="status">
          <span className="icon-tile mx-auto size-18 text-3xl"><Check aria-hidden="true" /></span>
          <h2 className="text-2xl font-extrabold">{t('Saved')}</h2>
          <p className="text-[0.9375rem] text-muted">{text}</p>
        </div>
        <div className="space-y-2.5">{children}</div>
        <div className="space-y-2.5">
          <button type="button" className="btn btn-primary btn-large" onClick={onDone}>{t('Done')}</button>
          <button type="button" className="btn btn-outline btn-large" onClick={onAgain}>{again}</button>
        </div>
        <div className="flex flex-wrap justify-between gap-2 text-sm font-bold">
          {entry && can('EditOld') ? <CancelEntry entry={entry} onDone={onDone} component={({ open }) => <button type="button" className="min-h-11 bad" onClick={open}>{t('Cancel this entry')}</button>} /> : <span />}
          <a className="inline-flex min-h-11 items-center text-accent" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer">{t('Share on WhatsApp')}</a>
        </div>
      </div>
    </Panel>
  </Page>;
}
