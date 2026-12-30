import { useState } from 'react';
import { SaveButton, SaveError } from '../shared/basics';
import { rs, rupees } from '../../data/format';
import type { Entry } from '../../data/model';
import { toTruck } from '../../data/read';
import withOverlay, { type OverlayProps, type OverlayTrigger } from '../../hoc/withOverlay';
import { afterClosing } from '../../hooks/overlayHistory';
import useDocument from '../../hooks/useDocument';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import Modal from '../../ui/modal';
import { Group, MoneyField, TextField } from '../shared/fields';
import { GoesInto, hadOf, homeOf } from '../stock/truck_return';
import { useWorkspace } from '../workspace/workspace';

const reasons = ['Entered twice', 'Wrong amount', 'Wrong person', 'Other'] as const;
const byBuyer = 'Buyer cancelled';
type Reason = (typeof reasons)[number] | typeof byBuyer;

/**
 * Entries are never deleted: a cancelled one stays in the book, and stock and balances go back. An open truck has one more reason, the
 * buyer: then nothing was wrong, and all of it comes back into your own stock.
 */
function CancelEntryPanel({ entry, onDone, ...tools }: OverlayProps & { entry: Entry; onDone?: () => void }) {
  const { t } = useLanguage();
  const { repo, can, base, warehouses } = useWorkspace();
  const found = useDocument(entry.kind === 'Truck' && entry.refId ? `${base}/trucks/${entry.refId}` : null, toTruck).data;
  const truck = found && !found.cancelled && !found.soldTo && !found.completed && !found.returned ? found : null;
  const [chosen, setReason] = useState<Reason>();
  const reason = chosen ?? (truck ? byBuyer : 'Entered twice');
  const comesBack = reason === byBuyer && truck;
  const [rent, setRent] = useState('');
  const [place, setPlace] = useState<string>();
  const into = place ?? (truck ? homeOf(truck, warehouses) : '');
  const [note, setNote] = useState('');
  const saving = useSave();
  const { busy, save } = saving;
  const cancel = () => save(() => (comesBack ? repo.returnTruck(comesBack.id, comesBack.drops.map(hadOf), rupees(rent), into, true) : repo.cancelEntry(entry, reason + (note.trim() ? ` · ${note.trim()}` : ''))), () => { toast.success(t('Entry cancelled')); tools.close(); if (onDone) afterClosing(onDone); });
  return <Modal {...tools} title={t('Cancel this entry?')}>
    <div className="space-y-3.5">
      <p className="text-sm"><b className="text-ink"><bdi>{t(entry.title)}{entry.amount !== 0 && can('SeeMoneyTotals') && ` · ${rs(entry.amount)}`}</bdi></b><br />{t(comesBack ? 'The whole load goes into My stock. What you bought for it stays bought.' : 'The entry stays in the book as Cancelled. Stock and balances go back as before.')}</p>
      <Group label={t('Why are you cancelling?')}><Chips label={t('Reason')} options={(truck ? [byBuyer, ...reasons] as const : reasons).map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} /></Group>
      {comesBack ? <><GoesInto value={into} onChange={setPlace} /><MoneyField label={t('Return rent')} value={rent} onText={setRent} /></> : <TextField label={t('Note (optional)')} value={note} onText={setNote} />}
      <SaveError form={saving} />
      <div className="sheet-end pair">
        <button type="button" className="btn btn-outline" disabled={busy} onClick={tools.close}>{t('Keep entry')}</button>
        <SaveButton form={saving} className="btn btn-delete" onClick={cancel}>{t('Cancel entry')}</SaveButton>
      </div>
    </div>
  </Modal>;
}
const CancelEntry = withOverlay(CancelEntryPanel) as (props: { entry: Entry; onDone?: () => void; component: OverlayTrigger }) => React.ReactNode;
export default CancelEntry;
