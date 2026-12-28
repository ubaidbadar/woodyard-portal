import { useState } from 'react';
import { Plus } from 'lucide-react';
import { hasType } from '../../data/model';
import { toStaff } from '../../data/read';
import withOverlay, { type OverlayProps } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import ChooseBox from '../shared/choose_box';
import { RowText } from '../shared/parts';
import { Mark } from '../shared/pick_people';
import QuickPerson from '../shared/quick_person';
import { useRecords, useWorkspace } from '../workspace/workspace';

interface InChargeProps { value: string | null; onChange: (name: string | null) => void }

/** Staff and labourers by name, with a new labourer at the end of the list. */
function InChargePanel({ value, onChange, ...tools }: OverlayProps & InChargeProps) {
  const { t } = useLanguage();
  const { everyone, can } = useWorkspace();
  const staff = useRecords('staff', toStaff);
  const [adding, setAdding] = useState(false);
  const people = new Map([
    ...everyone.filter((p) => hasType(p, 'Labourer')).map((p) => [p.name, t('Labourer')] as const),
    ...(staff.data ?? []).filter((s) => s.role !== 'Owner').map((s) => [s.name, t(s.role)] as const),
  ]);
  // Someone who has left stays readable on the warehouse they were chosen for.
  if (value && !people.has(value)) people.set(value, '');
  const pick = (name: string | null) => { onChange(name); tools.close(); };
  const row = (name: string | null, title: string, detail = '') => <button key={title} type="button" className="row" aria-pressed={value === name} onClick={() => pick(name)}><RowText title={title} detail={detail} /><Mark on={value === name} /></button>;
  if (adding) return <Modal {...tools} title={t('New labourer')}><QuickPerson type="Labourer" action="Add labourer" onAdded={pick} /></Modal>;
  return <Modal {...tools} title={t('In charge')}><div className="space-y-3.5">
    <div>{row(null, t('You (owner)'))}{[...people].map(([name, detail]) => row(name, name, detail))}</div>
    {can('EditPeople') && <button type="button" className="btn btn-outline btn-large" onClick={() => setAdding(true)}><Plus aria-hidden="true" />{t('New labourer')}</button>}
  </div></Modal>;
}
const PickInCharge = withOverlay(InChargePanel);

/** Who looks after a warehouse: staff or a labourer, saved by name. Left empty, it is the owner. */
export default function InChargeField(props: InChargeProps) {
  const { t } = useLanguage();
  return <PickInCharge {...props} component={({ open }) => <ChooseBox label={t('In charge')} text={props.value ?? t('You (owner)')} onClick={open} />} />;
}
