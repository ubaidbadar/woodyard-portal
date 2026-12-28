import { useState } from 'react';
import { SaveButton, SaveError } from '../shared/basics';
import { rs } from '../../data/format';
import type { Entry } from '../../data/model';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import { afterClosing } from '../../hooks/overlayHistory';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import Modal from '../../ui/modal';
import { Group, TextField } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';

const reasons = ['Entered twice', 'Wrong amount', 'Wrong person', 'Other'] as const;

/** Entries are never deleted: a cancelled one stays in the book, and stock and balances go back. */
function CancelEntryPanel({ entry, onDone, ...tools }: OverlayProps & { entry: Entry; onDone?: () => void }) {
  const { t } = useLanguage();
  const { repo, can } = useWorkspace();
  const [reason, setReason] = useState<(typeof reasons)[number]>('Entered twice');
  const [note, setNote] = useState('');
  const saving = useSave();
  const { busy, save } = saving;
  const cancel = () => save(() => repo.cancelEntry(entry, reason + (note.trim() ? ` · ${note.trim()}` : '')), () => { toast.success(t('Entry cancelled')); tools.close(); if (onDone) afterClosing(onDone); });
  return <Modal {...tools} title={t('Cancel this entry?')}>
    <div className="space-y-3.5">
      <p className="text-sm"><b className="text-ink"><bdi>{t(entry.title)}{entry.amount !== 0 && can('SeeMoneyTotals') && ` · ${rs(entry.amount)}`}</bdi></b><br />{t('The entry stays in the book as Cancelled. Stock and balances go back as before.')}</p>
      <Group label={t('Why are you cancelling?')}><Chips label={t('Reason')} options={reasons.map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} /></Group>
      <TextField label={t('Note (optional)')} value={note} onText={setNote} />
      <SaveError form={saving} />
      <div className="sheet-end grid grid-cols-2 gap-2.5">
        <button type="button" className="btn btn-outline" disabled={busy} onClick={tools.close}>{t('Keep entry')}</button>
        <SaveButton form={saving} type="button" className="btn btn-delete" onClick={cancel}>{t('Cancel entry')}</SaveButton>
      </div>
    </div>
  </Modal>;
}
const CancelEntry = withOverlay(CancelEntryPanel) as (props: { entry: Entry; onDone?: () => void; component: OverlayTrigger }) => React.ReactNode;
export default CancelEntry;
