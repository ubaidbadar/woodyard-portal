import { useState } from 'react';
import { useNavigate } from 'react-router';
import { dayMonth, munn, rs, signedRs } from '../../data/format';
import { statusLabel, type Entry } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import Modal from '../../ui/modal';
import { TextField } from '../shared/fields';
import { Group } from '../shared/fields';
import { Line, Notice, signTone } from '../shared/parts';
import Photo from '../shared/photo';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

const reasons = ['Entered twice', 'Wrong amount', 'Wrong person', 'Other'] as const;

/** One entry in full. Entries are never deleted: "Cancel entry" keeps it in the book and puts stock and balances back. */
function EntryPanel({ entry, ...tools }: OverlayProps & { entry: Entry }) {
  const { t } = useLanguage();
  const { can, repo, byId, warehouses, base } = useWorkspace();
  const navigate = useNavigate();
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState<(typeof reasons)[number]>('Entered twice');
  const [note, setNote] = useState('');
  const { busy, error, save } = useSave();
  const place = warehouses.find((w) => w.id === entry.warehouseId)?.name;
  const rates = can('SeeRates');
  return <Modal {...tools} title={t(cancelling ? 'Cancel this entry?' : 'Entry')}>
    <div className="space-y-4">
      <div>
        <p className="font-bold text-ink">{entry.title}</p>
        {entry.detail && <p className="text-sm text-muted">{entry.detail}</p>}
      </div>
      {cancelling ? <>
        <p className="text-sm">{t('The entry stays in the book as Cancelled. Stock and balances go back as before.')}</p>
        <Group label={t('Why are you cancelling?')}><Chips label={t('Reason')} options={reasons.map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} /></Group>
        <TextField label={t('Note (optional)')} value={note} onText={setNote} />
        {error && <Notice tone="bad">{error}</Notice>}
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn-outline" disabled={busy} onClick={() => setCancelling(false)}>{t('Keep entry')}</button>
          <button className="btn btn-danger" disabled={busy} aria-busy={busy} onClick={() => save(() => repo.cancelEntry(entry, reason + (note.trim() ? ` · ${note.trim()}` : '')), tools.close)}>{t('Cancel entry')}</button>
        </div>
      </> : <>
        <div className="space-y-2">
          <Line label={t('Date')} value={`${dayMonth(entry.day)}${entry.time ? ` · ${entry.time}` : ''}`} />
          {entry.by && <Line label={t('Added by')} value={entry.by} />}
          {place && <Line label={t('Warehouse')} value={place} />}
          {entry.weightKg !== 0 && <Line label={t('Weight')} value={`${munn(Math.abs(entry.weightKg))} ${t('munn')}`} />}
          {entry.amount !== 0 && <Line label={t('Amount')} value={can('SeeMoneyTotals') ? signedRs(entry.amount) : HIDDEN} tone={signTone(entry.amount)} />}
          <Line label={t('Status')} value={t(statusLabel[entry.status])} />
        </div>
        {entry.pickups.length > 0 && <div className="space-y-2 rounded-control bg-tint p-3">
          {entry.pickups.map((p, i) => <Line key={i} label={byId.get(p.workshopId)?.name ?? t('Workshop')} value={`${munn(p.kg)} ${t('munn')}${rates ? ` × ${rs(p.rate)}` : ''}`} />)}
        </div>}
        {entry.photos.length > 0 && <div className="flex flex-wrap gap-2">{entry.photos.map((id) => <Photo key={id} base={base} id={id} alt={entry.title} className="size-24 rounded-control" />)}</div>}
        <div className="flex flex-wrap gap-3">
          {entry.kind === 'Truck' && entry.refId && <button className="btn btn-outline" onClick={() => { tools.close(); void navigate(`/trucks/${entry.refId}`); }}>{t('Open truck')}</button>}
          {can('EditOld') && entry.status !== 'Cancelled' && <button className="btn btn-danger" onClick={() => setCancelling(true)}>{t('Cancel entry')}</button>}
        </div>
      </>}
    </div>
  </Modal>;
}
const EntryModal = withOverlay(EntryPanel) as (props: { entry: Entry; component: OverlayTrigger }) => React.ReactNode;

/** The entry's title as a button that opens it. */
export function EntryLink({ entry }: { entry: Entry }) {
  return <EntryModal entry={entry} component={({ open }) => <button type="button" className="-my-2.5 cursor-pointer py-2.5 text-start font-bold text-ink hover:text-accent" onClick={open}><bdi>{entry.title}</bdi></button>} />;
}

export function EntryAmount({ entry }: { entry: Entry }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  if (!entry.amount) return entry.weightKg ? <span className="amount">{munn(Math.abs(entry.weightKg))} {t('munn')}</span> : null;
  return <span className={`amount ${entry.status === 'Cancelled' ? '' : signTone(entry.amount) ?? ''}`}>{can('SeeMoneyTotals') ? signedRs(entry.amount) : HIDDEN}</span>;
}

/** Entry, details and amount; details move under the title on a phone. */
export function EntryTable({ entries, full }: { entries: Entry[]; full?: boolean }) {
  const { t } = useLanguage();
  return <table className="table">
    <thead><tr>
      {full && <th className="max-tab:hidden">{t('Time')}</th>}<th>{t('Entry')}</th><th className="max-tab:hidden">{t('Details')}</th>{full && <th className="max-desk:hidden">{t('Added by')}</th>}<th className="end">{t('Amount')}</th>
    </tr></thead>
    <tbody>{entries.map((e) => <tr key={e.id} data-cancelled={e.status === 'Cancelled' || undefined}>
      {full && <td className="whitespace-nowrap max-tab:hidden">{e.time}</td>}
      <td><EntryLink entry={e} /><span className="sub tab:hidden"><bdi>{[full && e.time, e.detail, full && e.by].filter(Boolean).join(' · ')}</bdi></span></td>
      <td className="text-muted max-tab:hidden"><bdi>{e.detail}</bdi></td>
      {full && <td className="max-desk:hidden">{e.by}</td>}
      <td className="end whitespace-nowrap"><EntryAmount entry={e} /></td>
    </tr>)}</tbody>
  </table>;
}
