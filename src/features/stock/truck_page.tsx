import { Link, useNavigate, useParams } from 'react-router';
import { Check, Info, Pencil, Truck as TruckIcon, X } from 'lucide-react';
import { dayMonth, munnAndKg, rs, weightChange } from '../../data/format';
import { sum, type Truck } from '../../data/model';
import { allBack, backKg, billKg, dropBill, dropPaid, factoryKg, isStraight, isWeighed, truckBill, truckLetGo, truckMoney, truckTo } from '../../data/truck_money';
import { toTruck } from '../../data/read';
import { withNumber } from '../../data/truck_numbers';
import useDocument from '../../hooks/useDocument';
import useSave, { type Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, Modal } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import { CameraButton, usePhotos } from '../shared/fields';
import { Result } from '../shared/form_layout';
import Page from '../shared/page';
import { EndFigure, Empty, Face, Line, Notice, Panel, QueryState, RowText, SaveError, Summary } from '../shared/parts';
import Photo from '../shared/photo';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { HIDDEN, useEntries, useWorkspace } from '../workspace/workspace';
import FactoryWeight from './factory_weight';
import OrderActions from './order_actions';
import Received from './received';
import { CostLines } from './sale_lines';
import StockSides from './stock_sides';
import TruckReturn from './truck_return';
import { ShareLines, SideLines } from './truck_shares';

/** One order: the bill and what is received of it, what was sent and what the factory weighed, the profit, and the slips. */
export default function TruckPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { base, byId, can } = useWorkspace();
  const navigate = useNavigate();
  const found = useDocument(`${base}/trucks/${id}`, toTruck);
  const trucks = usePaidTrucks().data?.trucks;
  const query = { ...found, data: found.data && withNumber(found.data, trucks ?? []) };
  // A changed truck has its old entry too, which is cancelled.
  const entries = useEntries({ where: [['refId', '==', id ?? '']] }).data?.filter((e) => e.kind === 'Truck');
  const entry = entries?.find((e) => e.status !== 'Cancelled');
  const truck = query.data;
  const cancelled = truck?.cancelled === true || (Boolean(entries?.length) && !entry);
  const locked = Boolean(truck?.completed);
  // Changing a truck takes back its old entry, which not everyone may do.
  const edit = truck && !truck.soldTo && !cancelled && !locked && !truck.returned && can('SendTrucks') && can('EditOld');
  const page = (cancel?: () => void, giveBack?: () => void) => <Page title={truck ? truckTo(truck, byId) : t('Truck')} subtitle={truck && t(dayMonth(truck.day))} back="/trucks"
    menu={[edit && { label: t('Edit'), icon: Pencil, onClick: () => void navigate(`/trucks/${truck.id}/edit`) }, edit && giveBack && { label: t('Truck returned'), icon: TruckIcon, onClick: giveBack }, cancel && { label: t('Cancel this entry'), icon: X, danger: true, onClick: cancel }]}>
    {cancelled && <Notice tone="bad" title={t('This truck was cancelled.')}>{t('Stock and balances went back as before.')}</Notice>}
    {truck?.completed && <Notice icon={Check} title={t('Order completed')}>{t(dayMonth(truck.completed.day))} · {t('Locked until the owner reopens it')}</Notice>}
    {truck?.returned && <Notice icon={Info} tone="wait" title={t(truck.returned.byBuyer ? 'Buyer cancelled' : 'Truck returned')}>{t(dayMonth(truck.returned.day))} · {munnAndKg(backKg(truck), t)} {t('went into My stock')}</Notice>}
    <QueryState query={query} shape="truck">{(found) => found ? <Detail truck={found} cancelled={cancelled} mayEdit={Boolean(edit)} /> : <Empty icon={TruckIcon} title={t('This truck was removed.')} />}</QueryState>
  </Page>;
  const withReturn = (cancel?: () => void) => (edit ? <Modal title={t('Truck returned')} component={({ open }) => page(cancel, open)}>{(close) => <TruckReturn truck={truck} close={close} />}</Modal> : page(cancel));
  return entry && !locked && can('EditOld') ? <CancelEntry entry={entry} component={({ open }) => withReturn(open)} /> : withReturn();
}

function Detail({ truck, cancelled, mayEdit }: { truck: Truck; cancelled: boolean; mayEdit: boolean }) {
  const { t } = useLanguage();
  const { can, byId, everyWarehouse } = useWorkspace();
  const form = useSave();
  const paid = usePaidTrucks().data?.drops.get(truck.id);
  const money = truckMoney(truck);
  const about = truck.soldTo ? [] : ([['From', isStraight(truck) ? '' : everyWarehouse.find((w) => w.id === truck.warehouseId)?.name], ['Truck number', truck.number], ['Driver', truck.driver], ['Truck owner', byId.get(truck.ownerId ?? '')?.name]] as const).filter(([, value]) => value);
  return <>
    {can('SeeRates') && <Bill truck={truck} paid={cancelled ? undefined : paid} />}
    {truck.drops.length > 1 && <Buyers truck={truck} paid={cancelled ? undefined : paid} />}
    {!truck.soldTo && <Weights truck={truck} change={mayEdit && truck.step === 'Delivered'} />}
    {about.length > 0 && <Panel className="space-y-2.5">{about.map(([label, value]) => <Line key={label} label={t(label)} value={value!} />)}</Panel>}
    {can('SeeProfit') && can('SeeRates') && <>
      <h2 className="section">{t(money.partners || truck.soldTo ? 'Who gets what' : money.whole < 0 ? 'Loss' : 'Profit')}</h2>
      {money.sides && <Card className="space-y-2.5"><ShareLines truck={truck} /><Result label={t(money.whole >= 0 ? 'Profit' : 'Loss')} value={rs(money.whole)} tone={money.whole >= 0 ? 'good' : 'bad'} /></Card>}
      {!truck.soldTo && <Panel className="space-y-2.5">{money.sides ? <SideLines truck={truck} /> : <CostLines truck={truck} />}</Panel>}
      {(truck.soldTo || (money.partners && !money.sides)) && <Card className="space-y-3"><StockSides truck={truck} paid={truck.soldTo ? `${truck.number} ${t('pays')}` : t('Sale, less truck costs')} /></Card>}
    </>}
    {!truck.soldTo && <TruckPhotos truck={truck} save={form.save} />}
    <SaveError form={form} />
    {!cancelled && <OrderActions truck={truck} paid={paid} form={form} />}
  </>;
}

/** The bill, and what is received, let go and left of it. The buyer's money pays his oldest truck first. */
function Bill({ truck, paid }: { truck: Truck; paid?: number[] }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const only = truck.drops.length === 1 && truck.drops[0]!.rate;
  return <Summary label={<>{t('Total bill')}{only && <> · <span className="amount font-normal">{rs(only)}</span> {t('per munn')}</>}</>} value={rs(truckBill(truck))}>
    {paid && can('SeeBuyerBalances') && <Received bill={truckBill(truck)} received={paid.reduce((all, one) => all + one, 0)} letGo={truckLetGo(truck)} bar={!truck.completed && !allBack(truck)} given={truck.returned ? sum(truck.drops, (d) => dropPaid(truck, d)) : 0} />}
  </Summary>;
}

/** Each buyer of a truck with more than one: his weight and rate, his bill and what is left of it. */
function Buyers({ truck, paid }: { truck: Truck; paid?: number[] }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const rates = can('SeeRates');
  return <>
    <h2 className="section">{t('Buyers on this truck')}</h2>
    <Panel rows>{truck.drops.map((d, i) => {
      const buyer = byId.get(d.buyerId);
      const left = dropBill(d) - (paid?.[i] ?? 0);
      return <Link key={i} to={`/people/${d.buyerId}`} className="row">
        <Face name={buyer?.name ?? '?'} photo={buyer?.photo} type="Buyer" />
        <RowText title={buyer?.name ?? t('Buyer')} detail={<bdi>{munnAndKg(billKg(d), t)}{rates && ` × ${rs(d.rate)}`}</bdi>} />
        <EndFigure value={rates ? rs(dropBill(d)) : HIDDEN} note={rates && paid && can('SeeBuyerBalances') && (left > 0 ? <span className="bad">{t('Left')} <span className="amount">{rs(left)}</span></span> : <span className="text-accent">{t('Paid')}</span>)} />
      </Link>;
    })}</Panel>
  </>;
}

/** What was sent beside what the factory weighed. Once it is there, "Change" corrects their weight. */
function Weights({ truck, change }: { truck: Truck; change: boolean }) {
  const { t } = useLanguage();
  const there = isWeighed(truck);
  const more = factoryKg(truck) - truck.kg;
  const figure = (label: string, value: string, tone = 'text-ink') => <p className="min-w-0 border-line text-note text-muted not-first:border-s not-first:ps-2.5">{t(label)}<b className={`block font-bold ${tone}`}>{value}</b></p>;
  return <>
    <h2 className="section"><span>{t('Weight')}</span>{change && <Modal title={t('Reached factory')} component={({ open }) => <button type="button" className="cursor-pointer text-note font-bold text-accent hover:underline" onClick={open}>{t('Change')}</button>}>{(close) => <FactoryWeight truck={truck} close={close} />}</Modal>}</h2>
    <Card className={`grid gap-2.5 ${truck.returned ? 'grid-cols-2' : 'grid-cols-[repeat(3,auto)]'}`}>
      {figure('Sent', munnAndKg(truck.kg, t))}
      {truck.returned ? figure('Came back', munnAndKg(backKg(truck), t)) : <>
      {figure('At factory', there ? munnAndKg(factoryKg(truck), t) : truck.step === 'Delivered' ? '—' : t('On road'))}
      {figure('Difference', there ? weightChange(more, t) : '—', there && more < -0.005 ? 'bad' : undefined)}
      </>}
    </Card>
  </>;
}

function TruckPhotos({ truck, save }: { truck: Truck; save: Save['save'] }) {
  const { t } = useLanguage();
  const { repo, base } = useWorkspace();
  const { add, error } = usePhotos((ids) => void save(() => repo.addTruckPhotos(truck.id, ids)));
  const label = t('Weighbridge slips and photos');
  return <>
    <h2 className="section items-center!"><span>{label} · {truck.photos.length}</span><CameraButton label={label} onFiles={add} className="-my-3 -me-3" /></h2>
    {error && <Notice tone="bad">{error}</Notice>}
    {truck.photos.length > 0 && <Card className="grid grid-cols-4 gap-2">{truck.photos.map((id) => <Photo key={id} base={base} id={id} alt={t('Weighbridge slip')} className="aspect-square w-full rounded-control" />)}</Card>}
  </>;
}
