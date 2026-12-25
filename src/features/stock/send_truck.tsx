import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import { munn, rs, rupees, today } from '../../data/format';
import { startBuyers } from '../../data/habits';
import { hasType, rentLabel, sum, truckMoney, type RentBy, type Truck } from '../../data/model';
import { toTruck } from '../../data/read';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useBack from '../../hooks/useBack';
import useDocument from '../../hooks/useDocument';
import useSave from '../../hooks/useSave';
import useSoon from '../../hooks/useSoon';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl, Select, toast } from '../../ui';
import Saved from '../records/saved';
import Costs, { realCosts } from '../shared/costs';
import { DateField, Group, NumberField, PhotosField, TextField, useUnits } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Line, RowText } from '../shared/parts';
import PickPeople, { addText } from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import { HIDDEN, useRecords, useWorkspace } from '../workspace/workspace';
import DropRate from './drop_rate';
import MoreDetails from './more_details';
import SaleLines from './sale_lines';
import { buyerOf, newDrop, oldRows, toDrop, truckBox, truckKg, usualRate, type DropRow, type TruckBox } from './truck_rows';
import useWeightRows from './useWeightRows';
import WarehousePick from './warehouse_pick';
import WeightRow, { askRate, RateText, UndoBar } from './weight_row';
import { shownWeight } from './weights';

/** How many trucks used lately wait under the number box. */
const LAST_TRUCKS = 6;

/**
 * Sawdust sold out of one warehouse to one or more buyers. One page, like Stock in: the truck, a weight for each buyer, one
 * button. The usual buyers and their rates are already there. With an id in the address it changes that truck.
 */
export default function SendTruck() {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const { id } = useParams();
  const trucks = useSoon(useRecords('trucks', toTruck, { order: 'createdAt', descending: true, count: 50 }));
  const old = useDocument(id ? `${base}/trucks/${id}` : null, toTruck).data;
  if (!trucks || (id && !old)) return <Page title={t(id ? 'Edit truck' : 'Send truck')}><Loading /></Page>;
  return <TruckForm trucks={trucks} old={old ?? undefined} />;
}

function TruckForm({ trucks, old }: { trucks: Truck[]; old?: Truck }) {
  const { t, urdu } = useLanguage();
  const units = useUnits();
  const navigate = useNavigate();
  const goBack = useBack(old ? `/trucks/${old.id}` : '/');
  const [params] = useSearchParams();
  const { warehouses, people, byId, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const buyers = people.filter((p) => hasType(p, 'Buyer'));
  const [box, setBox] = useState(() => truckBox(warehouses[0]?.id ?? '', today(), old));
  const set = (part: Partial<TruckBox>) => setBox({ ...box, ...part });
  const { rows, unit, added, removed, ...list } = useWeightRows<DropRow>(() => (old ? oldRows(old) : startBuyers(trucks, buyers, params.get('buyer') ?? undefined).map(newDrop)));
  const [sent, setSent] = useState<{ truck: Truck; entryId: string }>();
  const nameOf = (row: DropRow) => byId.get(buyerOf(row))?.name ?? '';

  const usual = (row: DropRow) => usualRate(byId.get(buyerOf(row)), trucks);
  const all = rows.map((row) => toDrop(row, unit, usual(row), old));
  // A buyer without a weight is not on the truck.
  const drops = all.filter((d) => d.kg > 0);
  const kg = truckKg(box, drops);
  const warehouse = warehouses.find((w) => w.id === box.warehouseId);
  const costs = realCosts(box.costs);
  const truck = {
    kg, drops, loadingLabour: rupees(box.loading), rent: rupees(box.rent), rentBy: box.rentBy, otherCosts: costs,
    // A truck being changed keeps the cost it was sent at.
    avgCostPerMunn: old?.warehouseId === box.warehouseId ? old.avgCostPerMunn : warehouse?.avgCostPerMunn ?? 0,
  };
  const spent = truck.loadingLabour + truck.rent + sum(costs, (c) => c.amount);
  const noRate = rates && rows.find((_, i) => all[i]!.kg > 0 && all[i]!.rate <= 0);

  const form = useSave({ warehouse: !warehouse && 'Choose a warehouse', number: !box.number.trim() && 'Type the truck number', munn: sum(drops, (d) => d.kg) > kg + 0.01 && 'Buyers get more than is on the truck' });
  const { errorOf, save, clear } = form;
  const submit = () => {
    if (!drops.length) return;
    // A missing rate opens its own sheet, which says what is wrong.
    if (noRate && box.number.trim()) return askRate(noRate.id);
    void save(async () => {
      const done = await repo.sendTruck({ ...truck, id: old?.id, warehouseId: box.warehouseId, number: box.number, driver: box.driver, ownerId: box.ownerId || null, slipPhotos: box.photos, day: box.day });
      if (!old) return setSent(done);
      // A changed truck goes back to its own page, which already shows the new figures.
      toast.success(t('Saved'));
      goBack();
    });
  };

  if (sent) {
    const money = truckMoney(sent.truck);
    return <Saved title={t('Send truck')} text={t("The truck is on the road. The buyers' balances are updated.")} entryId={sent.entryId} again={t('Open truck')} onAgain={() => void navigate(`/trucks/${sent.truck.id}`, { replace: true })}>
      <Line label={t('Truck')} value={sent.truck.number} /><Line label={t('Weight')} value={`${munn(sent.truck.kg)} ${t('munn')}`} /><Line label={t('Buyers')} value={String(sent.truck.drops.length)} />
      {rates && <Line label={t('Sale')} value={rs(money.sale)} />}
      {can('SeeProfit') && <Line label={t(money.profit >= 0 ? 'Profit' : 'Loss')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} />}
    </Saved>;
  }

  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose buyers')} people={buyers.filter((b) => !rows.some((row) => buyerOf(row) === b.id))} chosen={[]} add="Buyer" component={component}
    adding={{ text: (ids) => addText(t, urdu, ids.length, 'buyer') }} onChange={(ids) => { list.add(ids.map(newDrop)); clear(); }} detail={(p) => p.city} />;
  const lastTrucks = trucks.filter((x, i) => x.number && trucks.findIndex((other) => other.number === x.number) === i).slice(0, LAST_TRUCKS);
  const owners = people.filter((p) => p.type === 'TruckOwner');
  const plus = t('Add buyer');

  return <FormLayout title={t(old ? 'Edit truck' : 'Send truck')} form={form} boxes={['number', 'munn', 'day']} onSubmit={submit} off={!drops.length}
    action={!drops.length ? t('Type a weight to send') : noRate ? t('Add rate') : t(old ? 'Save' : 'Send truck')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={box.day} onText={(day) => set({ day })} error={errorOf('day')} />
      <WarehousePick label={t('From warehouse')} value={box.warehouseId} onChange={(warehouseId) => set({ warehouseId })} />
    </>}
    bar={drops.length ? { label: shownWeight(kg, unit, t), value: rates ? rs(truckMoney(truck).sale) : HIDDEN } : undefined}
    detailsTitle={t('Total sale')} details={rates && <SaleLines truck={truck} />}
    above={removed && <UndoBar name={nameOf(removed)} onUndo={list.undo} />}>
    <div className="space-y-2.5">
      <TextField className="uppercase" label={t('Truck number')} placeholder="LES-4521" autoComplete="off" value={box.number} onText={(number) => set({ number })} error={errorOf('number')} />
      {!old && lastTrucks.length > 0 && <div role="group" aria-label={t('Last trucks')} className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5">
        {lastTrucks.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={box.number.trim().toUpperCase() === x.number.toUpperCase()} onClick={() => set({ number: x.number, driver: x.driver, ownerId: x.ownerId ?? '' })}><bdi>{x.number}</bdi></button>)}
      </div>}
    </div>
    <Group label={t('Who buys it')} action={picker(({ open }) => <button type="button" className="btn btn-ghost btn-icon -me-3 text-ink" aria-label={plus} title={plus} onClick={open}><Plus aria-hidden="true" /></button>)}>
      <TabsCard label={t('Weight')} options={units} value={unit} onChange={list.changeUnit}>
        {rows.map((row, i) => <WeightRow key={row.id} row={row} name={nameOf(row)} unit={unit} added={added === row.id} onChange={list.change} onRemove={() => list.remove(row)}>
          {rates && <DropRate name={nameOf(row)} kg={all[i]!.kg} rate={all[i]!.rate} usual={usual(row)} onDone={(rate) => list.change({ ...row, rate })}
            component={({ open }) => <RateText id={row.id} rate={all[i]!.rate} missing={all[i]!.rate <= 0 && all[i]!.kg > 0} onClick={open} />} />}
        </WeightRow>)}
        {!rows.length && picker(({ open }) => <button type="button" className="row" onClick={open}><RowText title={t('No buyer yet')} detail={t('Tap to choose who buys it')} /></button>)}
      </TabsCard>
    </Group>
    <PhotosField label={t('Weighbridge slip')} ids={box.photos} onChange={(photos) => set({ photos })} />
    <MoreDetails error={errorOf('munn')} empty={t('Driver, truck rent, loading, other costs')} filled={[box.driver.trim(), spent > 0 && (rates ? rs(spent) : HIDDEN)]}>
      <TextField label={t('Driver')} value={box.driver} onText={(driver) => set({ driver })} />
      <Select label={t('Truck owner')} value={box.ownerId} options={[{ value: '', label: t('None') }, ...owners.map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => set({ ownerId: event.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t('Loading labour')} placeholder="Rs 0" value={box.loading} onText={(loading) => set({ loading })} />
        <NumberField label={t('Truck rent')} placeholder="Rs 0" value={box.rent} onText={(rent) => set({ rent })} />
      </div>
      {truck.rent > 0 && <Group label={t('Who pays the rent')}><SegmentedControl<RentBy> tone="inset" aria-label={t('Who pays the rent')} options={(['Me', 'Buyer', 'Shared'] as const).map((by) => [by, t(rentLabel[by])] as const)} value={box.rentBy} onChange={(rentBy) => set({ rentBy })} /></Group>}
      <Costs costs={box.costs} onChange={(next) => set({ costs: next })} />
      <NumberField label={t('Total weight on truck (munn)')} placeholder={drops.length ? munn(sum(drops, (d) => d.kg)) : '0'} hint={t('Only when it is more than the buyers get')} value={box.munn} onText={(text) => set({ munn: text })} error={errorOf('munn')} />
    </MoreDetails>
  </FormLayout>;
}
