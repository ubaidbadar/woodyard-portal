import { useState } from 'react';
import { useSearchParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { dayMonth, rs, rsMinus, rupees, today } from '../../data/format';
import { typeLabel, type Truck } from '../../data/model';
import { truckTo } from '../../data/truck_money';
import { toExpenseType, toTruck } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import { DateField, Group, MoneyField, PhotosField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Panel } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import Loading from '../shared/loading';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';
import useFields from '../../hooks/useFields';

export default function Expense() {
  const { t, urdu } = useLanguage();
  const leave = useLeave();
  const [params] = useSearchParams();
  const workspace = useWorkspace();
  /** Who it went to and when, as on Trucks. */
  const truckLabel = (x: Truck) => `${truckTo(x, workspace.byId)} · ${dayMonth(x.day)}`;
  const { warehouses, people, repo, business } = workspace;
  const typeQuery = useRecords('expenseTypes', toExpenseType, { order: 'order' });
  const types = typeQuery.data ?? [];
  const trucks = useRecords('trucks', toTruck, { order: 'createdAt', descending: true, count: 50 }).data ?? [];
  const [box, set] = useFields({ typeId: '', amount: '', warehouseId: params.get('warehouse') ?? '', truckId: '', paidToId: '', day: today() });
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
  return <FormLayout title={t('Expense')} form={form} boxes={['typeId', 'amount', 'paidToId', 'day']} action={t('Save expense')} bar={{ label: nameOf(type), value: rs(amount) }}
    onSubmit={() => save(async () => {
      await repo.saveExpense({ typeId: type!.id, amount, warehouseId: box.warehouseId || null, truckId: box.truckId || null, paidNow, photos, day: box.day }, type!.name, box.paidToId);
      toast.success(`${nameOf(type)} · ${rs(amount)} · ${t('Saved')}`);
      leave('/day-book');
    })}
    detailsTitle={t('Check before you save')} details={<>
      <Line label={nameOf(type)} value={rs(amount)} />
      {warehouse && <Line label={t('Warehouse')} value={warehouse.name} />}
      {truck && <Line label={t('Counts in profit of')} value={truckLabel(truck)} />}
      {paidNow ? <Result label={t('Cash in hand after')} value={moneyFor(workspace, 'SeeMoneyTotals', business.cash - amount, rsMinus)} /> : <Result label={t('To give')} value={rs(amount)} tone="bad" />}
    </>}>
    <Panel className="space-y-3.5">
      <Group label={t('Type')} error={errorOf('typeId')}>{typeQuery.loading ? <Loading shape="chips" /> : <Chips label={t('Type')} options={types.filter((item) => item.shown).map((item) => [item.id, nameOf(item)] as const)} value={box.typeId} onChange={(typeId) => set({ typeId })} />}</Group>
      <div className="grid gap-3">
        <MoneyField label={t('Amount')} value={box.amount} onText={(text) => set({ amount: text })} error={errorOf('amount')} required />
        <DateField label={t('Date')} value={box.day} onText={(day) => set({ day })} error={errorOf('day')} />
        <Select label={t('Warehouse')} value={box.warehouseId} options={[none, ...warehouses.map((w) => ({ value: w.id, label: w.name }))]} onChange={(event) => set({ warehouseId: event.target.value })} />
        <Select label={t('Truck (optional)')} value={box.truckId} options={[none, ...trucks.filter((x) => !x.soldTo).map((x) => ({ value: x.id, label: truckLabel(x) }))]} onChange={(event) => set({ truckId: event.target.value })} />
      </div>
    </Panel>
    <Panel className="space-y-3.5">
      <PersonField label={t(paidNow ? 'Paid to (optional)' : 'Pay to')} title={t('Paid to')} placeholder={t('Choose a person')} people={people} chosen={box.paidToId ? [box.paidToId] : []} onChange={([id]) => set({ paidToId: id ?? '' })} detail={(p) => t(typeLabel[p.type])} error={errorOf('paidToId')} />
      <Group label={t('Payment')}>
        <Chips label={t('Payment')} options={[['now', t('Paid now')], ['later', t('Pay later')]] as const} value={paidNow ? 'now' : 'later'} onChange={(when) => setPaidNow(when === 'now')} />
        <p className="text-[0.8125rem] text-muted">{t('Pay later keeps it in "To give" until you pay.')}</p>
      </Group>
      <PhotosField label={t('Bill photo')} ids={photos} onChange={setPhotos} />
    </Panel>
  </FormLayout>;
}
