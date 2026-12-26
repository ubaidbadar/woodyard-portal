import { useParams, useSearchParams } from 'react-router';
import { munn, rs, rupees, today } from '../../data/format';
import { startBuyers } from '../../data/habits';
import { sum, type Truck } from '../../data/model';
import { fromStock } from '../../data/postings';
import { toLot, toTruck } from '../../data/read';
import { ownBusinessId, take, type StockPart } from '../../data/lots';
import { isStraight, truckMoney } from '../../data/truck_money';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useDocument from '../../hooks/useDocument';
import useFields from '../../hooks/useFields';
import useSave from '../../hooks/useSave';
import useSoon from '../../hooks/useSoon';
import { useLanguage } from '../../i18n/language';
import { realCosts } from '../shared/costs';
import { DateField, MoneyField, NumberField, PhotosField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import PickPeople, { addText } from '../shared/pick_people';
import { HIDDEN, isBuyer, usePeople, useRecords, useWorkspace } from '../workspace/workspace';
import DropRow from './drop_row';
import MoreDetails from './more_details';
import RowsCard from './rows_card';
import SaleLines from './sale_lines';
import StraightTruck from './straight_truck';
import { DriverAndOwner, RentAndCosts, TruckNumber, useSendTruck, type TruckFormProps } from './truck_form_parts';
import { buyerOf, newDrop, oldRows, toDrop, truckBox, truckKg, usualRate, type DropRow as Row, type TruckBox } from './truck_rows';
import useWeightRows from './useWeightRows';
import WarehousePick from './warehouse_pick';
import { askRate, UndoBar } from './weight_row';
import { shownWeight } from './weights';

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
  return <TruckForm trucks={trucks.filter((x) => !x.soldTo)} old={old ?? undefined} />;
}

/** Out of a warehouse, or straight from the workshops. A new truck starts the way the last one was filled, and at the workshops when there is no stock. */
function TruckForm({ trucks, old }: { trucks: Truck[]; old?: Truck }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  const [box, set] = useFields<TruckBox>(() => {
    const straight = (trucks[0] && isStraight(trucks[0])) || !warehouses.some((w) => w.stockKg > 0);
    return truckBox(straight ? '' : warehouses[0]?.id ?? '', today(), old);
  });
  const straight = old ? isStraight(old) : box.warehouseId === '';
  const from = !(old && straight) && <WarehousePick label={t('From')} value={box.warehouseId} onChange={(warehouseId) => set({ warehouseId })} workshops={!old} />;
  const Form = straight ? StraightTruck : StockTruck;
  return <Form trucks={trucks} old={old} box={box} set={set} from={from} />;
}

function StockTruck({ trucks, old, box, set, from }: TruckFormProps) {
  const { t, urdu } = useLanguage();
  const [params] = useSearchParams();
  const { warehouses, byId, can } = useWorkspace();
  const rates = can('SeeRates');
  const buyers = usePeople(isBuyer).filter((p) => !ownBusinessId(p));
  const lots = useRecords('lots', toLot, { where: [['kg', '>', 0]] }).data ?? [];
  const { rows, unit, added, removed, ...list } = useWeightRows<Row>(() => (old ? oldRows(old) : startBuyers(trucks, buyers, params.get('buyer') ?? undefined).map(newDrop)));
  const nameOf = (row: Row) => byId.get(buyerOf(row))?.name ?? '';

  const usual = (row: Row) => usualRate(byId.get(buyerOf(row)), trucks);
  const all = rows.map((row) => toDrop(row, unit, usual(row), old));
  // A buyer without a weight is not on the truck.
  const drops = all.filter((d) => d.kg > 0);
  const kg = truckKg(box, drops);
  const warehouse = warehouses.find((w) => w.id === box.warehouseId);
  const costs = realCosts(box.costs);
  const truck = {
    kg, drops, loadingLabour: rupees(box.loading), rent: rupees(box.rent), rentBy: box.rentBy, otherCosts: costs,
    // A truck being changed keeps the cost it was sent at.
    avgCostPerMunn: old?.warehouseId === box.warehouseId ? old.avgCostPerMunn : Math.round(warehouse?.avgCostPerMunn ?? 0),
    ...fromStock, parts: [] as StockPart[],
  };
  // A truck being changed keeps what it took while its weight stays the same.
  if (warehouse) truck.parts = old?.warehouseId === warehouse.id && old.kg === kg ? old.parts : take(lots, warehouse, Math.min(kg, warehouse.stockKg)).parts;
  const spent = truck.loadingLabour + truck.rent + sum(costs, (c) => c.amount);
  const noRate = rates && rows.find((_, i) => all[i]!.kg > 0 && all[i]!.rate <= 0);

  const form = useSave({ warehouse: !warehouse && 'Choose a warehouse', number: !box.number.trim() && 'Type the truck number', munn: sum(drops, (d) => d.kg) > kg + 0.01 && 'Buyers get more than is on the truck' });
  const { errorOf, clear } = form;
  const { send, sent } = useSendTruck(form, box, old);
  const submit = () => {
    if (!drops.length) return;
    // A missing rate opens its own sheet, which says what is wrong.
    if (noRate && box.number.trim()) return askRate(noRate.id);
    send({ ...truck, warehouseId: box.warehouseId });
  };

  if (sent) return sent;

  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose buyers')} people={buyers.filter((b) => !rows.some((row) => buyerOf(row) === b.id))} chosen={[]} add="Buyer" component={component}
    adding={{ text: (ids) => addText(t, urdu, ids.length, 'buyer') }} onChange={(ids) => { list.add(ids.map(newDrop)); clear(); }} detail={(p) => p.city} />;

  return <FormLayout title={t(old ? 'Edit truck' : 'Send truck')} form={form} boxes={['number', 'munn', 'day']} onSubmit={submit} off={!drops.length}
    action={!drops.length ? t('Type a weight to send') : noRate ? t('Add rate') : t(old ? 'Save' : 'Send truck')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={box.day} onText={(day) => set({ day })} error={errorOf('day')} />
      {from}
    </>}
    bar={drops.length ? { label: shownWeight(kg, unit, t), value: rates ? rs(truckMoney(truck).sale) : HIDDEN } : undefined}
    detailsTitle={t('Total sale')} details={rates && <SaleLines truck={truck} />}
    above={removed && <UndoBar name={nameOf(removed)} onUndo={list.undo} />}>
    <TruckNumber trucks={trucks} old={old} box={box} set={set} error={errorOf('number')} />
    <RowsCard title={t('Who buys it')} add={t('Add buyer')} picker={picker} unit={unit} onUnit={list.changeUnit} empty={!rows.length && [t('No buyer yet'), t('Tap to choose who buys it')]}>
      {rows.map((row, i) => <DropRow key={row.id} row={row} name={nameOf(row)} unit={unit} added={added === row.id} kg={all[i]!.kg} rate={all[i]!.rate} usual={usual(row)} onChange={list.change} onRemove={list.remove} />)}
    </RowsCard>
    <PhotosField label={t('Weighbridge slip')} ids={box.photos} onChange={(photos) => set({ photos })} />
    <MoreDetails error={errorOf('munn')} empty={t('Driver, truck rent, loading, other costs')} filled={[box.driver.trim(), spent > 0 && (rates ? rs(spent) : HIDDEN)]}>
      <DriverAndOwner box={box} set={set} />
      <div className="grid grid-cols-2 gap-3">
        <MoneyField label={t('Loading labour')} value={box.loading} onText={(loading) => set({ loading })} />
        <MoneyField label={t('Truck rent')} value={box.rent} onText={(rent) => set({ rent })} />
      </div>
      <RentAndCosts box={box} set={set} rent={truck.rent} />
      <NumberField label={t('Total weight on truck (munn)')} placeholder={drops.length ? munn(sum(drops, (d) => d.kg)) : '0'} hint={t('Only when it is more than the buyers get')} value={box.munn} onText={(text) => set({ munn: text })} error={errorOf('munn')} />
    </MoreDetails>
  </FormLayout>;
}
