import { fullDay, rs } from '../../data/format';
import type { Person, RateChange } from '../../data/model';
import { toRateChange } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Panel, RowText } from '../shared/parts';
import { useRecords, useWorkspace } from '../workspace/workspace';

const SHOWN = 3;

/** What this person's rate was before, newest first. Written by itself whenever the rate changes. */
export default function RateHistory({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const rates = useRecords(can('SeeRates') ? `${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}/rates` : null, toRateChange, { order: 'createdAt', descending: true, count: 100 }).data ?? [];
  if (!rates.length) return null;
  return <Panel rows title={t('Rate history')} action={rates.length > SHOWN && <Modal title={t('Rate history')} component={({ open }) => <button type="button" className="btn btn-text" onClick={open}>{t('See all')}</button>}><Rows rates={rates} p={p} /></Modal>}>
    <Rows rates={rates.slice(0, SHOWN)} p={p} />
  </Panel>;
}

function Rows({ rates, p }: { rates: RateChange[]; p: Person }) {
  const { t } = useLanguage();
  return <div>{rates.map((r) => <div key={r.id} className="row">
    <RowText title={<bdi>{r.to === null ? t('Rate removed') : `${rs(r.to)} ${t('per munn')}`}</bdi>} detail={[r.from !== null && `${t('Before')} ${rs(r.from)}`, r.entryId && t(p.type === 'Buyer' ? 'Truck' : 'Stock in'), r.by].filter(Boolean).join(' · ')} />
    <span className="text-sm text-muted"><bdi>{t(fullDay(r.day))}</bdi></span>
  </div>)}</div>;
}
