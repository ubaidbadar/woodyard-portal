import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banknote, ChevronDown } from 'lucide-react';
import { rs, rupees } from '../../data/format';
import { startBuyers, startPickups } from '../../data/habits';
import { hasPartner, KG_PER_MUNN, sum, type Pickup } from '../../data/model';
import { isStraight, truckMoney } from '../../data/truck_money';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, Chips } from '../../ui';
import { realCosts } from '../shared/costs';
import { DateField, Group, NumberField, PhotosField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import IconButton from '../shared/icon_button';
import { PersonLine, RowText } from '../shared/parts';
import PickPeople, { addText } from '../shared/pick_people';
import { HIDDEN, isBuyer, isCollector, isSupplier, isWorkshop, usePeople, useWorkspace } from '../workspace/workspace';
import DropRate from './drop_rate';
import MoreDetails from './more_details';
import PurchaseRow from './purchase_row';
import RowsCard from './rows_card';
import SaleLines from './sale_lines';
import { newRow, rowProblems, toPickup, type Purchase } from './stock_rows';
import { DriverAndOwner, RentAndCosts, TruckNumber, useSendTruck, type TruckFormProps } from './truck_form_parts';
import { oldPurchases, usualRate } from './truck_rows';
import { ShareLines, SideLines } from './truck_shares';
import useWeightRows from './useWeightRows';
import { askRate, RateText, UndoBar } from './weight_row';
import { shownWeight } from './weights';

const CASH = 'cash';

/** A truck filled straight at the workshops for one buyer: what was picked up, who gets it, and the costs. Who gets what of the profit is worked out from them. */
export default function StraightTruck({ trucks, old, box, set, from }: TruckFormProps) {
  const { t, urdu } = useLanguage();
  const [params] = useSearchParams();
  const { byId, business, can } = useWorkspace();
  const rates = can('SeeRates');
  const workshops = usePeople(isWorkshop);
  const buyers = usePeople(isBuyer);
  const suppliers = usePeople(isSupplier);
  const shares = usePeople(isCollector).length > 0;
  const { rows, unit, added, removed, ...list } = useWeightRows<Purchase>(() => (old ? oldPurchases(old) : startPickups(trucks, workshops).map(newRow)));
  const [buyerId, setBuyer] = useState(() => old?.drops[0]?.buyerId ?? startBuyers(trucks, buyers, params.get('buyer') ?? undefined)[0] ?? '');
  const [saleRate, setSaleRate] = useState(old?.drops[0] ? String(old.drops[0].rate) : '');
  // Until something else is chosen: who sold the last truck, or the only one there is.
  const lastSupplier = trucks.find(isStraight)?.supplyPartnerId;
  const [supply, setSupply] = useState(old ? old.supplyPartnerId ?? '' : (suppliers.find((p) => p.id === lastSupplier) ?? suppliers[0])?.id ?? '');

  const buyer = byId.get(buyerId);
  const nameOf = (row: Purchase) => (row.cash ? t('Bought with cash') : byId.get(row.id)?.name ?? '');
  /** Who shares in a workshop: what was agreed when the truck was saved, or for a new one what holds today. */
  const partnerOf = (row: Purchase) => { const before = old?.pickups.find((p) => p.workshopId === row.id); return (before ? before.partnerId : byId.get(row.id)?.partnerId) || undefined; };
  const all = rows.map((row): Pickup => { const partnerId = partnerOf(row); return { ...toPickup(row, unit, byId.get(row.id)), ...(partnerId && { partnerId }) }; });
  const pickups = all.filter((p) => p.kg > 0);
  const filled = rows.filter((_, i) => all[i]!.kg > 0);
  const kg = sum(pickups, (p) => p.kg);
  const usual = usualRate(buyer, trucks);
  const rate = rupees(saleRate) || usual;
  const costs = realCosts(box.costs);
  const truck = {
    kg, drops: buyer ? [{ buyerId, kg, rate, receivedKg: null, paid: old?.drops[0]?.paid ?? 0, less: rupees(box.less) }] : [], loadingLabour: 0, rent: rupees(box.rent), rentBy: box.rentBy, otherCosts: costs, avgCostPerMunn: 0,
    pickups, collectCost: rupees(box.collect), insideRate: rupees(box.inside) || business.insideRate, supplyPartnerId: supply || null,
  };
  const partners = hasPartner(truck);
  const money = truckMoney(truck);

  const form = useSave({ number: !box.number.trim() && 'Type the truck number', buyer: !buyer && 'Choose who buys it', less: truck.drops.length > 0 && kg > 0 && truck.drops[0]!.less >= (kg / KG_PER_MUNN) * rate && rate > 0 && 'It must be less than the bill' });
  const { errorOf, clear } = form;
  const { send, sent } = useSendTruck(form, box, old);
  // What is missing opens its own pop-up, which says what is wrong.
  const unclear = filled.find((row) => Object.values(rowProblems(row, toPickup(row, unit, byId.get(row.id)), rates)).some(Boolean))?.id ?? (!rates ? undefined : buyer && rate <= 0 ? 'buyer' : partners && truck.insideRate <= 0 ? 'inside' : undefined);
  const submit = () => {
    if (!pickups.length) return;
    if (unclear && buyer && box.number.trim()) return askRate(unclear);
    send({ ...truck, warehouseId: '' });
  };
  if (sent) return sent;

  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose workshops')} people={workshops.filter((w) => !rows.some((row) => row.id === w.id))} chosen={[]} add="Workshop" component={component}
    adding={{ text: (ids) => addText(t, urdu, ids.filter((id) => id !== CASH).length, 'workshop', ids.includes(CASH)) }}
    onChange={(ids) => { list.add(ids.map((id) => (id === CASH ? newRow() : newRow(id)))); clear(); }} detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')}
    extra={rates ? { id: CASH, title: t('Bought with cash'), detail: t('Not from a workshop'), icon: Banknote } : undefined} />;
  const buyerPicker = (component: OverlayTrigger) => <PickPeople title={t('Choose buyers')} people={buyers} chosen={buyer ? [buyerId] : []} add="Buyer" component={component} detail={(p) => p.city}
    onChange={([id]) => { if (id && id !== buyerId) { setBuyer(id); setSaleRate(''); clear(); } }} />;
  const profit = can('SeeProfit');
  const weight = shownWeight(kg, unit, t);

  return <FormLayout title={t(old ? 'Edit truck' : 'Send truck')} form={form} boxes={['number', 'buyer', 'less', 'day']} onSubmit={submit} off={!pickups.length}
    action={!pickups.length ? t('Type a weight to send') : unclear ? t('Add rate') : t(old ? 'Save' : 'Send truck')}
    actions={<><DateField variant="text" label={t('Date')} value={box.day} onText={(day) => set({ day })} error={errorOf('day')} />{from}</>}
    bar={!pickups.length ? undefined : profit ? { label: `${weight} · ${t(money.profit < 0 ? 'Loss' : 'Your profit')}`, value: rs(money.profit), tone: money.profit < 0 ? 'bad' : 'text-accent' } : { label: weight, value: rates ? rs(money.sale) : HIDDEN }}
    detailsTitle={t(profit ? 'Who gets what' : 'Total sale')} details={!rates ? undefined : profit && partners ? <><ShareLines truck={truck} /><hr className="border-line" /><SideLines truck={truck} /></> : <SaleLines truck={truck} />}
    above={removed && <UndoBar name={nameOf(removed)} onUndo={list.undo} />}>
    <TruckNumber trucks={trucks} old={old} box={box} set={set} error={errorOf('number')} />
    <RowsCard title={t('Picked up from')} add={t('Add workshop or cash purchase')} picker={picker} unit={unit} onUnit={list.changeUnit} empty={!rows.length && [t('No workshop yet'), t('Tap to choose where you picked up from')]}>
      {rows.map((row, i) => <PurchaseRow key={row.id} row={row} name={nameOf(row)} workshop={row.cash ? undefined : byId.get(row.id)} unit={unit} added={added === row.id} whose={shares ? t(all[i]!.partnerId ? 'Half' : 'Mine') : undefined} onChange={list.change} onRemove={list.remove} />)}
    </RowsCard>
    <Group label={t('Sold to')} error={errorOf('buyer')}><Card padding="none" className="px-4 py-1.5">
      {!buyer ? buyerPicker(({ open }) => <button type="button" className="row" onClick={open}><RowText title={t('No buyer yet')} detail={t('Tap to choose who buys it')} /></button>)
        : <div className="row"><PersonLine person={buyer}>{rates && <DropRate name={buyer.name} kg={kg} rate={rate} usual={usual} onDone={setSaleRate} component={({ open }) => <RateText id="buyer" rate={rate} missing={rate <= 0 && kg > 0} onClick={open} />} />}</PersonLine>
          {buyerPicker(({ open }) => <IconButton icon={ChevronDown} look="end" label={t('Change buyer')} onClick={open} />)}</div>}
    </Card></Group>
    <Card className="space-y-3">
      {rates && partners && <div className="flex items-center justify-between gap-3 text-sm"><span className="text-body">{t('Price to my business')}</span>
        <DropRate name={t('Price to my business')} kg={kg} rate={truck.insideRate} usual={business.insideRate} onDone={(inside) => set({ inside })} component={({ open }) => <RateText id="inside" rate={truck.insideRate} missing={truck.insideRate <= 0 && kg > 0} onClick={open} />} /></div>}
      <div className="grid grid-cols-2 gap-3">
        <NumberField label={t('Labour, rickshaw')} placeholder="Rs 0" value={box.collect} onText={(collect) => set({ collect })} />
        <NumberField label={t('Truck rent')} placeholder="Rs 0" value={box.rent} onText={(rent) => set({ rent })} />
      </div>
    </Card>
    <PhotosField label={t('Weighbridge slip')} ids={box.photos} onChange={(photos) => set({ photos })} />
    <MoreDetails error={errorOf('less')} empty={t('Driver, other costs, buyer pays less')} filled={[box.driver.trim(), costs.length > 0 && (rates ? rs(sum(costs, (c) => c.amount)) : HIDDEN), rupees(box.less) > 0 && rates && `${t('Buyer pays less')} ${rs(rupees(box.less))}`]}>
      {suppliers.length > 0 && <Group label={t('Who sells it with you')}><Chips label={t('Who sells it with you')} options={[...suppliers.map((p) => [p.id, p.name] as const), ['', t('Only me')] as const]} value={supply} onChange={setSupply} /></Group>}
      <DriverAndOwner box={box} set={set} />
      <RentAndCosts box={box} set={set} rent={truck.rent} />
      {rates && <NumberField label={t('Buyer pays less by')} placeholder="Rs 0" hint={t('When you let some of the bill go')} value={box.less} onText={(less) => set({ less })} error={errorOf('less')} />}
    </MoreDetails>
  </FormLayout>;
}
