import { Link, useParams } from 'react-router';
import { Check, FileText, Pencil, Truck as TruckIcon } from 'lucide-react';
import { dayMonth, munn, plural, rs } from '../../data/format';
import type { Truck, TruckDrop } from '../../data/model';
import { dropBill, isStraight, truckMoney } from '../../data/truck_money';
import { toTruck } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import useSave, { type Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, toast } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import { PhotosField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Line, Notice, Panel, QueryState, RowText, SaveButton, SaveError } from '../shared/parts';
import Photo from '../shared/photo';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { HIDDEN, useEntries, useWorkspace } from '../workspace/workspace';
import { CostLines } from './sale_lines';
import StockSides from './stock_sides';
import StraightTruck from './straight_truck_page';
import IconButton from '../shared/icon_button';

const steps = [['Loaded', 'Loaded'], ['OnRoad', 'On road'], ['Delivered', 'Delivered']] as const;
const stepOf = (truck: Truck) => steps.findIndex(([step]) => step === truck.step);

/** One truck: where it goes and how far it is, what each buyer gets, its costs and profit, and the slips. */
export default function TruckPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { base, byId, can } = useWorkspace();
  const query = useDocument(`${base}/trucks/${id}`, toTruck);
  // A changed truck has its old entry too, which is cancelled.
  const entries = useEntries({ where: [['refId', '==', id ?? '']] }).data?.filter((e) => e.kind === 'Truck');
  const entry = entries?.find((e) => e.status !== 'Cancelled');
  const truck = query.data;
  const cancelled = Boolean(entries?.length) && !entry;
  // Changing a truck takes back its old entry, which not everyone may do.
  const edit = truck && !truck.soldTo && !cancelled && can('SendTrucks') && can('EditOld');
  const straight = truck && (isStraight(truck) || truck.soldTo);
  const page = (cancel?: () => void) => <Page title={!truck ? t('Truck') : `${t(truck.soldTo ? 'Sold to' : 'Truck')} ${truck.number}`.trim()} subtitle={straight && [dayMonth(truck.day), `${munn(truck.kg)} ${t('munn')}`, !truck.soldTo && byId.get(truck.drops[0]?.buyerId ?? '')?.name].filter(Boolean).join(' · ')}
    actions={edit && <IconButton icon={Pencil} to={`/trucks/${truck.id}/edit`} label={t('Edit truck')} />}
    menu={[cancel && { label: t('Cancel this entry'), icon: FileText, danger: true, onClick: cancel }]}>
    {cancelled && <Notice tone="bad" title={t('This truck was cancelled.')}>{t('Stock and balances went back as before.')}</Notice>}
    <QueryState query={query} shape="details">{(found) => found ? straight ? <StraightTruck truck={found} cancelled={cancelled} /> : <Detail truck={found} cancelled={cancelled} /> : <Empty icon={TruckIcon} title={t('This truck was removed.')} />}</QueryState>
  </Page>;
  return entry && can('EditOld') ? <CancelEntry entry={entry} component={({ open }) => page(open)} /> : page();
}

function Detail({ truck, cancelled }: { truck: Truck; cancelled: boolean }) {
  const { t } = useLanguage();
  const { byId, everyWarehouse, can, repo } = useWorkspace();
  const saving = useSave();
  const { save } = saving;
  const paid = usePaidTrucks().data?.drops.get(truck.id);
  const at = stepOf(truck);
  const from = everyWarehouse.find((w) => w.id === truck.warehouseId);
  const cities = [...new Set(truck.drops.map((d) => byId.get(d.buyerId)?.city).filter(Boolean))].join(', ');
  return <>
    <section className="banner">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm"><bdi>{from?.city || from?.name}</bdi> → <bdi>{cities}</bdi></p>
        <span className="amount rounded-pill bg-on-accent/20 px-3 py-1.5 text-[0.8125rem]">{dayMonth(truck.day)}</span>
      </div>
      <p className="amount text-start text-3xl font-extrabold tracking-tight">{munn(truck.kg)} <span className="text-base">{t('munn')}</span></p>
      <p className="mt-0.5 text-sm">{[truck.driver && `${t('Driver')} ${truck.driver}`, truck.ownerId && byId.get(truck.ownerId)?.name].filter(Boolean).join(' · ')}</p>
      <ol className="mt-5 grid grid-cols-3 text-center text-[0.8125rem]">{steps.map(([step, label], i) => <li key={step} aria-current={i === at ? 'step' : undefined} className={`flex flex-col items-center gap-2 ${i <= at ? 'font-bold' : 'opacity-75'}`}>
        <span aria-hidden="true" className={`inline-flex size-8 items-center justify-center rounded-full ${i <= at ? 'bg-on-accent text-hero-end' : 'bg-on-accent/20'}`}>{i < at || at === 2 ? <Check /> : i === at ? <span className="size-3 rounded-full bg-hero-end" /> : null}</span>{t(label)}
      </li>)}</ol>
    </section>
    <SaveError form={saving} />
    {truck.step !== 'Delivered' && !cancelled && <SaveButton form={saving} className="btn btn-primary btn-large" onClick={() => save(() => repo.markDelivered(truck.id), () => toast.success(t('Marked delivered')))}><Check aria-hidden="true" />{t('Mark delivered')}</SaveButton>}
    <h2 className="section"><span>{t('Buyers on this truck')}</span><span className="sub">{truck.drops.length} {t(plural(truck.drops.length, 'drop'))}</span></h2>
    {truck.drops.map((d, i) => <Drop key={i} drop={d} paid={paid?.[i]} />)}
    <h2 className="section">{t('Costs of this truck')}</h2>
    <Panel className="space-y-2.5">
      <Line label={t('Sale')} value={can('SeeRates') ? rs(truckMoney(truck).sale) : HIDDEN} />
      <CostLines truck={truck} />
    </Panel>
    {truckMoney(truck).partners && can('SeeProfit') && <><h2 className="section">{t('Who gets what')}</h2><Card className="space-y-3"><StockSides truck={truck} paid={t('Sale, less truck costs')} /></Card></>}
    <TruckPhotos truck={truck} save={save} />
  </>;
}

export function TruckPhotos({ truck, save }: { truck: Truck; save: Save['save'] }) {
  const { t } = useLanguage();
  const { repo, base } = useWorkspace();
  return <Panel><PhotosField label={`${t('Weighbridge slips and photos')} · ${truck.photos.length}`} ids={[]} onChange={(ids) => void save(() => repo.addTruckPhotos(truck.id, ids))} />
    {truck.photos.length > 0 && <div className="mt-2 grid grid-cols-4 gap-2">{truck.photos.map((id) => <Photo key={id} base={base} id={id} alt={t('Weighbridge slip')} className="aspect-square w-full rounded-control" />)}</div>}
  </Panel>;
}

/** What one buyer gets, what it comes to, and how much of that is paid. */
function Drop({ drop: d, paid }: { drop: TruckDrop; paid?: number }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const buyer = byId.get(d.buyerId);
  const rates = can('SeeRates');
  const box = (label: string, value: string) => <span className="min-w-0 rounded-control bg-canvas px-3 py-2"><span className="sub">{t(label)}</span><span className="amount block text-start text-ink">{value}</span></span>;
  return <Card padding="none"><Link to={`/people/${d.buyerId}`} className="block space-y-2.5 rounded-card p-3.5 transition-colors hover:bg-tint">
    <span className="flex items-center gap-3"><Face name={buyer?.name ?? '?'} photo={buyer?.photo} type="Buyer" /><RowText title={buyer?.name ?? t('Buyer')} detail={buyer?.city} /></span>
    <span className="grid grid-cols-3 gap-2">{box('Sent', `${munn(d.kg)} ${t('munn')}`)}{box('Rate', rates ? rs(d.rate) : HIDDEN)}{box('Amount', rates ? rs(dropBill(d)) : HIDDEN)}</span>
    {rates && can('SeeBuyerBalances') && paid !== undefined && <span className="flex flex-wrap justify-between gap-2 text-[0.8125rem] text-muted">
      <span>{t('Buyer paid')} <b className="amount good font-semibold">{rs(paid)}</b></span>
      {paid < dropBill(d) && <span>{t('Still to take')} <b className="amount bad font-semibold">{rs(dropBill(d) - paid)}</b></span>}
    </span>}
  </Link></Card>;
}
