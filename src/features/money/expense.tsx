import { useState } from 'react';
import { useNavigate } from 'react-router';
import { rs, rupees, today } from '../../data/format';
import { typeLabel, UserError } from '../../data/model';
import { toExpenseType, toTruck } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import { DateField, Group, NumberField, PhotosField } from '../shared/fields';
import FormPage from '../shared/form_page';
import { PersonField } from '../shared/pick_people';
import { useRecords, useWorkspace } from '../workspace/workspace';

export default function Expense() {
  const { t, urdu } = useLanguage();
  const navigate = useNavigate();
  const { warehouses, people, repo } = useWorkspace();
  const types = useRecords('expenseTypes', toExpenseType, { order: 'order' }).data ?? [];
  const trucks = useRecords('trucks', toTruck, { order: 'createdAt', descending: true, count: 50 }).data ?? [];
  const [form, setForm] = useState({ typeId: '', amount: '', warehouseId: '', truckId: '', paidToId: '', day: today() });
  const set = (field: keyof typeof form) => (text: string) => setForm({ ...form, [field]: text });
  const [paidNow, setPaidNow] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const { busy, error, errorOf, save, clear } = useSave();
  const none = { value: '', label: t('None') };
  return <FormPage title={t('Expense')} subtitle={t('Rent, diesel, bags, tea, repair')} note={form.truckId ? 'Shown on this truck' : 'Saved with date and time'} busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    const type = types.find((item) => item.id === form.typeId);
    if (!type) throw new UserError('Choose what it was for.', 'typeId');
    await repo.saveExpense({ typeId: type.id, amount: rupees(form.amount), warehouseId: form.warehouseId || null, truckId: form.truckId || null, paidNow, photos, day: form.day }, type.name, form.paidToId);
    toast.success(`${type.name} · ${rs(rupees(form.amount))} · ${t('Saved')}`);
    void navigate('/day-book', { replace: true });
  })}>
    <Group label={t('Type')} error={errorOf('typeId')}><Chips wrap label={t('Type')} options={types.filter((item) => item.shown).map((item) => [item.id, (urdu && item.urdu) || item.name] as const)} value={form.typeId} onChange={set('typeId')} /></Group>
    <NumberField className="h-16 text-2xl font-extrabold" label={`${t('Amount')} (Rs)`} placeholder="0" value={form.amount} onText={set('amount')} error={errorOf('amount')} required />
    <div className="grid grid-cols-2 gap-4">
      <Select label={t('Warehouse')} value={form.warehouseId} options={[none, ...warehouses.map((w) => ({ value: w.id, label: w.name }))]} onChange={(event) => set('warehouseId')(event.target.value)} />
      <Select label={t('Truck')} value={form.truckId} options={[none, ...trucks.map((x) => ({ value: x.id, label: x.number }))]} onChange={(event) => set('truckId')(event.target.value)} />
    </div>
    <Group label={t('Payment')}>
      <Chips label={t('Payment')} options={[['now', t('Paid now')], ['later', t('Pay later')]] as const} value={paidNow ? 'now' : 'later'} onChange={(when) => setPaidNow(when === 'now')} />
      <p className="text-sm text-muted">{t('Pay later keeps it in "To give" until you pay.')}</p>
    </Group>
    <PersonField label={t(paidNow ? 'Paid to (optional)' : 'Pay to')} title={t('Paid to')} placeholder={t('Choose a person')} people={people} chosen={form.paidToId ? [form.paidToId] : []} onChange={([id]) => set('paidToId')(id ?? '')} detail={(p) => t(typeLabel[p.type])} error={errorOf('paidToId')} />
    <div className="max-w-52"><DateField label={t('Date')} value={form.day} onText={set('day')} error={errorOf('day')} /></div>
    <PhotosField label={t('Add bill photo')} ids={photos} onChange={setPhotos} />
  </FormPage>;
}
