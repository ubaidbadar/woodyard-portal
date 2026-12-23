import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { rs, rsMinus, rupees, today } from '../../data/format';
import { typeLabel } from '../../data/model';
import { toExpenseType, toTruck } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import { DateField, Group, NumberField, PhotosField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Panel } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import Loading from '../shared/loading';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';

export default function Expense() {
  const { t, urdu } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const workspace = useWorkspace();
  const { warehouses, people, repo, business } = workspace;
  const typeQuery = useRecords('expenseTypes', toExpenseType, { order: 'order' });
  const types = typeQuery.data ?? [];
  const trucks = useRecords('trucks', toTruck, { order: 'createdAt', descending: true, count: 50 }).data ?? [];
  const [box, setBox] = useState({ typeId: '', amount: '', warehouseId: params.get('warehouse') ?? '', truckId: '', paidToId: '', day: today() });
  const set = (field: keyof typeof box) => (text: string) => setBox({ ...box, [field]: text });
  const [paidNow, setPaidNow] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);
  const amount = rupees(box.amount);
  const type = types.find((item) => item.id === box.typeId);
  const nameOf = (item?: (typeof types)[number]) => (item ? (urdu && item.urdu) || item.name : t('Expense'));
  const form = useSave({ typeId: !type && 'Choose what it was for.', amount: amount <= 0 && 'Type how much it was.', paidToId: !paidNow && !box.paidToId && 'Choose who you will pay.' });
  const { save, errorOf } = form;
  const none = { value: '', label: t('None') };
  const warehouse = warehouses.find((w) => w.id === box.warehouseId);
  const truck = trucks.find((x) => x.id === box.truckId);
  return <FormLayout title={t('Expense')} subtitle={t('Rent, diesel, bags, tea, repair')} form={form} boxes={['typeId', 'amount', 'paidToId', 'day']} action={t('Save expense')} bar={{ label: nameOf(type), value: rs(amount) }}
    onSubmit={() => save(async () => {
      await repo.saveExpense({ typeId: type!.id, amount, warehouseId: box.warehouseId || null, truckId: box.truckId || null, paidNow, photos, day: box.day }, type!.name, box.paidToId);
      toast.success(`${nameOf(type)} · ${rs(amount)} · ${t('Saved')}`);
      void navigate('/day-book', { replace: true });
    })}
    summary={<>
      <Line label={nameOf(type)} value={rs(amount)} />
      {warehouse && <Line label={t('Warehouse')} value={warehouse.name} />}
      {truck && <Line label={t('Counts in profit of')} value={truck.number} />}
      {paidNow ? <Result label={t('Cash in hand after')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash - amount, rsMinus)} /> : <Result label={t('To give')} value={rs(amount)} tone="bad" />}
    </>}>
    <Panel><div className="space-y-3.5">
      <Group label={t('Type')} error={errorOf('typeId')}>{typeQuery.loading ? <Loading shape="chips" /> : <Chips label={t('Type')} options={types.filter((item) => item.shown).map((item) => [item.id, nameOf(item)] as const)} value={box.typeId} onChange={set('typeId')} />}</Group>
      <div className="grid gap-3 tab:grid-cols-2">
        <NumberField label={t('Amount')} placeholder="Rs 0" value={box.amount} onText={set('amount')} error={errorOf('amount')} required />
        <DateField label={t('Date')} value={box.day} onText={set('day')} error={errorOf('day')} />
        <Select label={t('Warehouse')} value={box.warehouseId} options={[none, ...warehouses.map((w) => ({ value: w.id, label: w.name }))]} onChange={(event) => set('warehouseId')(event.target.value)} />
        <Select label={t('Truck (optional)')} value={box.truckId} options={[none, ...trucks.map((x) => ({ value: x.id, label: x.number }))]} onChange={(event) => set('truckId')(event.target.value)} />
      </div>
    </div></Panel>
    <Panel><div className="space-y-3.5">
      <PersonField label={t(paidNow ? 'Paid to (optional)' : 'Pay to')} title={t('Paid to')} placeholder={t('Choose a person')} people={people} chosen={box.paidToId ? [box.paidToId] : []} onChange={([id]) => set('paidToId')(id ?? '')} detail={(p) => t(typeLabel[p.type])} error={errorOf('paidToId')} />
      <Group label={t('Payment')}>
        <Chips label={t('Payment')} options={[['now', t('Paid now')], ['later', t('Pay later')]] as const} value={paidNow ? 'now' : 'later'} onChange={(when) => setPaidNow(when === 'now')} />
        <p className="text-[0.8125rem] text-muted">{t('Pay later keeps it in "To give" until you pay.')}</p>
      </Group>
      <PhotosField label={t('Add bill photo')} ids={photos} onChange={setPhotos} />
    </div></Panel>
  </FormLayout>;
}
