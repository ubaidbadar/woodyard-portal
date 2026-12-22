import { UserPlus } from 'lucide-react';
import { hasType } from '../../data/model';
import { toStaff } from '../../data/read';
import { useLanguage } from '../../i18n/language';
import { Modal, Select } from '../../ui';
import QuickPerson from '../shared/quick_person';
import { useRecords, useWorkspace } from '../workspace/workspace';

/** Who looks after a warehouse: staff or a labourer, saved by name. Left empty, it is the owner. */
export default function InChargeField({ value, onChange }: { value: string | null; onChange: (name: string | null) => void }) {
  const { t } = useLanguage();
  const { everyone, can } = useWorkspace();
  const staff = useRecords('staff', toStaff);
  const names = [...new Set([
    ...(staff.data ?? []).filter((s) => s.role !== 'Owner').map((s) => s.name),
    ...everyone.filter((p) => hasType(p, 'Labourer')).map((p) => p.name),
    // Someone who has left stays readable on the warehouse they were chosen for.
    ...(value ? [value] : []),
  ])];
  return <div className="flex items-end gap-2">
    <Select label={t('In charge')} value={value ?? ''} options={[{ value: '', label: t('You (owner)') }, ...names.map((name) => ({ value: name, label: name }))]} onChange={(event) => onChange(event.target.value || null)} />
    {can('EditPeople') && <Modal title={t('New labourer')} component={({ open }) => <button type="button" className="btn btn-outline btn-icon shrink-0" aria-label={t('New labourer')} title={t('New labourer')} onClick={open}><UserPlus aria-hidden="true" /></button>}>
      {(close) => <QuickPerson type="Labourer" action="Add labourer" onAdded={(name) => { onChange(name); close(); }} />}
    </Modal>}
  </div>;
}
