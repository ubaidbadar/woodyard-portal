import { useNavigate } from 'react-router';
import { dayMonth, munn, rs, signedMunn, signedRs } from '../../data/format';
import { statusLabel, type Entry } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import { Line, signTone } from '../shared/parts';
import Photo from '../shared/photo';
import CancelEntry from './cancel_entry';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

/** One entry in full. */
function EntryPanel({ entry, ...tools }: OverlayProps & { entry: Entry }) {
  const { t } = useLanguage();
  const { can, byId, everyWarehouse, base } = useWorkspace();
  const navigate = useNavigate();
  const place = everyWarehouse.find((w) => w.id === entry.warehouseId)?.name;
  const rates = can('SeeRates');
  return <Modal {...tools} title={t('Entry')}>
    <div className="space-y-4">
      <div>
        <p className="font-bold text-ink">{entry.title}</p>
        {entry.detail && <p className="text-sm text-muted">{entry.detail}</p>}
      </div>
      <>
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
          {can('EditOld') && entry.status !== 'Cancelled' && <CancelEntry entry={entry} onDone={tools.close} component={({ open }) => <button className="btn btn-danger" onClick={open}>{t('Cancel this entry')}</button>} />}
        </div>
      </>
    </div>
  </Modal>;
}
const EntryModal = withOverlay(EntryPanel) as (props: { entry: Entry; component: OverlayTrigger }) => React.ReactNode;

/** The entry's title as a button that opens it. */
export function EntryLink({ entry }: { entry: Entry }) {
  return <EntryModal entry={entry} component={({ open }) => <button type="button" className="-my-2.5 cursor-pointer py-2.5 text-start font-semibold text-ink hover:text-accent" onClick={open}><bdi>{entry.title}</bdi></button>} />;
}

export function EntryAmount({ entry }: { entry: Entry }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const weight = entry.weightKg !== 0 && <span className="amount">{signedMunn(entry.weightKg)} {t('munn')}</span>;
  if (!can('SeeMoneyTotals')) return weight || <span className="font-semibold text-ink">{t(statusLabel[entry.status])}</span>;
  if (!entry.amount) return weight || null;
  return <span className={`amount ${entry.status === 'Cancelled' ? '' : signTone(entry.amount) ?? ''}`}>{signedRs(entry.amount)}</span>;
}

/** Entry, details and amount; details move under the title on a phone. */
export function EntryTable({ entries, full, dates }: { entries: Entry[]; full?: boolean; dates?: boolean }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const when = (e: Entry) => [dates && dayMonth(e.day), full && e.time].filter(Boolean).join(' · ');
  return <table className="table">
    <thead><tr>
      {(full || dates) && <th className="max-tab:hidden">{t(dates ? 'Date' : 'Time')}</th>}<th>{t('Entry')}</th><th className="max-tab:hidden">{t('Details')}</th>{full && <th className="max-desk:hidden">{t('Added by')}</th>}<th className="end">{t(can('SeeMoneyTotals') ? 'Amount' : 'Weight')}</th>
    </tr></thead>
    <tbody>{entries.map((e) => <tr key={e.id} data-cancelled={e.status === 'Cancelled' || undefined}>
      {(full || dates) && <td className="whitespace-nowrap max-tab:hidden"><bdi>{when(e)}</bdi></td>}
      <td><EntryLink entry={e} /><span className="sub tab:hidden"><bdi>{[when(e), e.detail, full && e.by].filter(Boolean).join(' · ')}</bdi></span></td>
      <td className="text-muted max-tab:hidden"><bdi>{e.detail}</bdi></td>
      {full && <td className="max-desk:hidden">{e.by}</td>}
      <td className="end whitespace-nowrap"><EntryAmount entry={e} /></td>
    </tr>)}</tbody>
  </table>;
}
