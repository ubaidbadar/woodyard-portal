import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { rs, munnAndKg, rupees, today } from '../../data/format';
import { startBuyers, startPickups } from '../../data/habits';
import { HALF, sum, type Truck } from '../../data/model';
import { toTruck } from '../../data/read';
import { ownBusinessId, take } from '../../data/lots';
import { dropBill, isPriced, stockKg, truckMoney } from '../../data/truck_money';
import useDocument from '../../hooks/useDocument';
import useFields from '../../hooks/useFields';
import useSave from '../../hooks/useSave';
import useSoon from '../../hooks/useSoon';
import { useLanguage } from '../../i18n/language';
import { Card, Chips } from '../../ui';
import { realCosts } from '../shared/costs';
import { DateField, Group, MoneyField, PhotosField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { HIDDEN, isBuyer, isCollector, isSupplier, isWorkshop, useLots, usePeople, useTrucks, useWorkspace } from '../workspace/workspace';
import InsidePrice from './inside_price';
import MoreDetails from './more_details';
import PickedUpFrom from './picked_up_from';
import SaleLines from './sale_lines';
import SoldTo from './sold_to';
import { loadedRows, newRow, rowProblems, STOCK, toPickup, type Purchase } from './stock_rows';
import { DriverAndOwner, RentAndCosts, TruckNumber, useSendTruck } from './truck_form_parts';
import { isMany, newDrop, oldRows, payProblem, truckBox, type DropRow, type TruckBox } from './truck_rows';
import { ShareLines, SideLines } from './truck_shares';
import useTruckDrops from './useTruckDrops';
import useTruckLoad, { usePlaces } from './useTruckLoad';
import useWeightRows from './useWeightRows';
import { askRate, UndoBar } from './weight_row';
import { personOf } from './weights';

/**
 * Sawdust sold to a buyer: your own stock, what was bought at the workshops for it, or both. One page, like Stock in: a weight for each
 * place it was picked up from, who buys all of it and what he pays now, one button. The truck's number is not needed, so it waits in
 * "More details". The usual workshops and buyer are already there. With an id in the address it changes that truck.
 */
export default function SendTruck() {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const { id } = useParams();
  const trucks = useSoon(useTrucks());
  const old = useDocument(id ? `${base}/trucks/${id}` : null, toTruck).data;
  if (!trucks || (id && !old)) return <Page title={t(id ? 'Edit truck' : 'Send truck')}><Loading /></Page>;
  return <TruckForm trucks={trucks.filter((x) => !x.soldTo)} old={old ?? undefined} />;
}

function TruckForm({ trucks, old }: { trucks: Truck[]; old?: Truck }) {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const { warehouses, byId, business, can } = useWorkspace();
  const rates = can('SeeRates');
  const profit = can('SeeProfit');
  const takes = rates && can('AddMoney');
  const workshops = usePeople(isWorkshop);
  const buyers = usePeople(isBuyer).filter((p) => !ownBusinessId(p));
  const suppliers = usePeople(isSupplier);
  const shares = usePeople(isCollector).length > 0;
  const lots = useLots().data ?? [];
  const places = usePlaces(old);
  const many = isMany(old);

  const [box, set] = useFields<TruckBox>(() => truckBox(warehouses.find((w) => w.stockKg > 0)?.id ?? '', today(), old));
  const from = places.find((w) => w.id === box.warehouseId);
  const loaded = useWeightRows<Purchase>(() => (old ? loadedRows(stockKg(old), old.pickups) : [...(warehouses.some((w) => w.stockKg > 0) ? [newRow(STOCK)] : []), ...startPickups(trucks, workshops).map(newRow)]));
  const sold = useWeightRows<DropRow>(() => (old ? oldRows(old) : startBuyers(trucks, buyers, params.get('buyer') ?? undefined).slice(0, 1).map(newDrop)));
  // Until something else is chosen: who sold the last truck, or the only one there is.
  const lastSupplier = trucks.find((x) => x.pickups.length > 0)?.supplyPartnerId;
  const [supply, setSupply] = useState(old ? old.supplyPartnerId ?? '' : (suppliers.find((p) => p.id === lastSupplier) ?? suppliers[0])?.id ?? '');

  const { rows, unit } = loaded;
  const { own, bought, each, pickups, kg } = useTruckLoad(rows, unit, old);
  const { drops, usual } = useTruckDrops(sold.rows, many ? unit : 'Kg', kg, trucks, old);
  const costs = realCosts(box.costs);
  const labour = rupees(box.labour);
  // A truck being changed keeps the cost it was sent at, and its parts while the weight out of the warehouse stays.
  const same = old && own > 0 && old.warehouseId === box.warehouseId ? old : undefined;
  const truck = {
    warehouseId: own > 0 ? box.warehouseId : '', kg, drops: drops.filter((d) => d.kg > 0), pickups,
    // Bringing it from the workshops is part of what the sawdust cost; without them it was the loading.
    loadingLabour: pickups.length ? 0 : labour, collectCost: pickups.length ? labour : 0,
    rent: rupees(box.rent), rentBy: box.rentBy, otherCosts: costs, avgCostPerMunn: own > 0 ? same?.avgCostPerMunn ?? Math.round(from?.avgCostPerMunn ?? 0) : 0,
    parts: own <= 0 || !from ? [] : same && stockKg(same) === own ? same.parts : take(lots, from, Math.min(own, from.stockKg)).parts,
    insideRate: pickups.length ? rupees(box.inside) || business.insideRate : 0, supplyPartnerId: pickups.length ? supply || null : null,
    // The same partner keeps the percentage the truck was saved with.
    supplyShare: old && supply === old.supplyPartnerId ? old.supplyShare : byId.get(supply)?.sharePercent ?? HALF,
  };
  const money = truckMoney(truck);
  // No profit or loss is said until every rate is there.
  const priced = isPriced(truck);

  // What is wrong with what each buyer pays; empty when it is right.
  const wrongPay = sold.rows.map((row, i) => (takes && payProblem(row, dropBill(drops[i]!))) || '');
  // As text, so the compiler sees that it did not change and leaves the button alone.
  const form = useSave({ buyer: !sold.rows.length && 'Choose who buys it', pay: `${wrongPay.find(Boolean) ?? ''}`, munn: sum(truck.drops, (d) => d.kg) > kg + 0.01 && 'Buyers get more than is on the truck' });
  const { errorOf, clear } = form;
  const { send, sent } = useSendTruck(form, box, old);
  // What is missing opens its own pop-up, which says what is wrong.
  const unclear = bought.find((row) => each[row.id]!.kg > 0 && Object.values(rowProblems(row, toPickup(row, unit, byId.get(personOf(row))), rates)).some(Boolean))?.id
    ?? (!rates ? undefined : sold.rows.find((_, i) => drops[i]!.kg > 0 && drops[i]!.rate <= 0)?.id ?? (money.sides && truck.insideRate <= 0 ? 'inside' : undefined));
  const submit = () => {
    if (kg <= 0) return;
    if (unclear && sold.rows.length) return askRate(unclear);
    send(truck);
  };
  if (sent) return sent;

  const weight = munnAndKg(kg, t);
  const nameOf = (id: string, cash = false) => (id === STOCK ? t('My stock') : cash ? t('Bought with cash') : byId.get(personOf({ id }))?.name ?? '');
  const gone = loaded.removed;
  const whoGets = profit && priced && money.sides;

  return <FormLayout title={t(old ? 'Edit truck' : 'Send truck')} form={form} boxes={['buyer', 'pay', 'day']} onSubmit={submit} off={kg <= 0}
    action={kg <= 0 ? t('Type a weight to send') : unclear ? t('Add rate') : t(old ? 'Save' : 'Send truck')}
    actions={<DateField variant="text" label={t('Date')} value={box.day} onText={(day) => set({ day })} error={errorOf('day')} />}
    bar={kg <= 0 ? undefined : !profit ? { label: weight, value: rates ? rs(money.sale) : HIDDEN }
      : !priced ? { label: `${weight} · ${t('Total cost')}`, value: rs(money.sawdust + money.costs) }
        : { label: `${weight} · ${t(money.profit < 0 ? 'Loss' : money.partners ? 'Your profit' : 'Profit')}`, value: rs(money.profit), tone: money.profit < 0 ? 'bad' : 'text-accent' }}
    detailsTitle={t(whoGets ? 'Who gets what' : 'Total sale')} details={!rates ? undefined : whoGets ? <><ShareLines truck={truck} /><hr className="border-line" /><SideLines truck={truck} /></> : <SaleLines truck={truck} />}
    above={gone && <UndoBar name={nameOf(gone.id, gone.cash)} onUndo={loaded.undo} />}>
    <PickedUpFrom list={loaded} onUnit={(next) => { loaded.changeUnit(next); if (many) sold.changeUnit(next); }} pickups={each} shares={shares}
      places={places} warehouseId={box.warehouseId} onWarehouse={(warehouseId) => set({ warehouseId })} nameOf={nameOf} onAdded={clear} />
    <SoldTo list={sold} many={many} unit={many ? unit : 'Kg'} buyers={buyers} drops={drops} usual={usual} error={errorOf('buyer')} payErrors={errorOf('pay') ? wrongPay : undefined} onPicked={clear} />
    <Card className="space-y-3">
      {rates && money.sides && <InsidePrice kg={sum(pickups, (p) => p.kg)} rate={truck.insideRate} onDone={(inside) => set({ inside })} />}
      <div className="grid grid-cols-2 gap-3">
        <MoneyField label={t('Labour, rickshaw')} value={box.labour} onText={(text) => set({ labour: text })} />
        <MoneyField label={t('Truck rent')} value={box.rent} onText={(rent) => set({ rent })} />
      </div>
    </Card>
    <MoreDetails empty={t('Truck number, driver, other costs, slip photos')} filled={[box.number.trim().toUpperCase(), box.driver.trim(), costs.length > 0 && (rates ? rs(sum(costs, (c) => c.amount)) : HIDDEN), box.photos.length > 0 && `${box.photos.length} ${t('photos')}`]}>
      <TruckNumber trucks={trucks} old={old} box={box} set={set} />
      {suppliers.length > 0 && bought.length > 0 && <Group label={t('Who sells it with you')}><Chips label={t('Who sells it with you')} options={[...suppliers.map((p) => [p.id, p.name] as const), ['', t('Only me')] as const]} value={supply} onChange={setSupply} /></Group>}
      <DriverAndOwner box={box} set={set} />
      <RentAndCosts box={box} set={set} rent={truck.rent} />
      <PhotosField label={t('Slip photos')} ids={box.photos} onChange={(photos) => set({ photos })} />
    </MoreDetails>
  </FormLayout>;
}
