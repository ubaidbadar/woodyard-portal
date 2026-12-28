import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowDownToLine, ArrowLeftRight, Banknote, HandCoins, ReceiptText, Scale, Truck, Users, type LucideIcon } from 'lucide-react';
import { dayMonth, munn, rs, signedMunn, signedRs } from '../../data/format';
import { sourceName, statusLabel, type Entry, type EntryKind } from '../../data/model';
import { isPayment } from '../../data/postings';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import { Line, RowText, signTone } from '../shared/parts';
import Photo from '../shared/photo';
import CancelEntry from './cancel_entry';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import LongList from '../shared/long_list';

/** One entry in full. */
function EntryPanel({ entry, ...tools }: OverlayProps & { entry: Entry }) {
  const { t } = useLanguage();
  const { can, byId, everyWarehouse, base } = useWorkspace();
  const navigate = useNavigate();
  const place = everyWarehouse.find((w) => w.id === entry.warehouseId)?.name;
  const rates = can('SeeRates');
  return <Modal {...tools} title={t('Entry')}>
    <div className="space-y-4">
      <div data-cancelled={entry.status === 'Cancelled' || undefined}>
        <p className="font-bold text-ink">{t(entry.title)}</p>
        {entry.detail && <p className="text-sm text-muted">{t(entry.detail)}</p>}
      </div>
      <>
        <div className="space-y-2">
          <Line label={t('Date')} value={t(`${dayMonth(entry.day)}${entry.time ? ` · ${entry.time}` : ''}`)} />
          {entry.by && <Line label={t('Added by')} value={entry.by} />}
          {place && <Line label={t('Warehouse')} value={place} />}
          {entry.weightKg !== 0 && <Line label={t('Weight')} value={`${munn(Math.abs(entry.weightKg))} ${t('munn')}`} />}
          {entry.amount !== 0 && <Line label={t('Amount')} value={can('SeeMoneyTotals') ? signedRs(entry.amount) : HIDDEN} tone={signTone(entry.amount)} />}
          <Line label={t('Status')} value={t(statusLabel[entry.status])} />
        </div>
        {entry.pickups.length > 0 && <div className="space-y-2 rounded-control bg-tint p-3">
          {entry.pickups.map((p, i) => <Line key={i} label={t(sourceName(p, byId))} value={`${munn(p.kg)} ${t('munn')}${rates ? ` × ${rs(p.rate)}` : ''}`} />)}
        </div>}
        {entry.photos.length > 0 && <div className="flex flex-wrap gap-2">{entry.photos.map((id) => <Photo key={id} base={base} id={id} alt={entry.title} className="size-24 rounded-control" />)}</div>}
        <div className="flex flex-wrap gap-3">
          {entry.kind === 'Truck' && entry.refId && <button className="btn btn-outline" onClick={() => { tools.close(); void navigate(`/trucks/${entry.refId}`); }}>{t(entry.title.startsWith('Sold to') ? 'See details' : 'Open truck')}</button>}
          {can('EditOld') && entry.status !== 'Cancelled' && isPayment(entry) && <button className="btn btn-outline" onClick={() => { tools.close(); void navigate(`/money-out?change=${entry.id}`); }}>{t('Edit payment')}</button>}
          {can('EditOld') && entry.status !== 'Cancelled' && <CancelEntry entry={entry} onDone={tools.close} component={({ open }) => <button className="btn btn-danger" onClick={open}>{t('Cancel this entry')}</button>} />}
        </div>
      </>
    </div>
  </Modal>;
}
const EntryModal = withOverlay(EntryPanel) as (props: { entry: Entry; component: OverlayTrigger }) => ReactNode;

const icons: Record<EntryKind, LucideIcon> = { StockIn: ArrowDownToLine, Truck, MoneyIn: Banknote, MoneyOut: HandCoins, Advance: HandCoins, Wages: Users, Expense: ReceiptText, Move: ArrowLeftRight, Correction: Scale };

/** One line of any list of entries: what it was, when, and the number at the end. A tap opens it. */
export function EntryRow({ entry: e, when, children }: { entry: Entry; when?: string; children: ReactNode }) {
  const { t } = useLanguage();
  const Icon = icons[e.kind];
  const cancelled = e.status === 'Cancelled';
  const inside = <>
    <span className="icon-tile"><Icon aria-hidden="true" /></span>
    <RowText title={<bdi>{t(e.title)}</bdi>} detail={<bdi>{t([when, e.detail].filter(Boolean).join(' · '))}</bdi>} />
    {children}
  </>;
  if (e.kind === 'StockIn' && !cancelled) return <Link to={`/stock-ins/${e.id}`} className="row">{inside}</Link>;
  return <EntryModal entry={e} component={({ open }) => <button type="button" className="row" data-cancelled={cancelled || undefined} onClick={open}>{inside}</button>} />;
}

function Amount({ entry }: { entry: Entry }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const weight = entry.weightKg !== 0 && <span className="amount text-sm text-ink">{signedMunn(entry.weightKg)} {t('munn')}</span>;
  if (!can('SeeMoneyTotals')) return weight || <span className="text-sm font-semibold text-ink">{t(statusLabel[entry.status])}</span>;
  if (!entry.amount) return weight || null;
  return <span className={`amount text-sm ${signTone(entry.amount) ?? ''}`}>{signedRs(entry.amount)}</span>;
}

/** Entries under each other, as in the app. `dates` when they are of several days. */
export function EntryRows({ entries, dates }: { entries: Entry[]; dates?: boolean }) {
  return <LongList items={entries} first={50}>{(e) => <EntryRow key={e.id} entry={e} when={dates ? dayMonth(e.day) : e.time}><Amount entry={e} /></EntryRow>}</LongList>;
}
