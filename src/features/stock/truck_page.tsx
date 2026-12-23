import { Link, useParams } from 'react-router';
import { Check, FileText, Truck as TruckIcon } from 'lucide-react';
import { dayMonth, fullDay, int, munn, plural, rs } from '../../data/format';
import { pickupBill, rentLabel, truckMoney, type Truck } from '../../data/model';
import { toEntry, toTruck } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import { PhotosField } from '../shared/fields';
import { Result } from '../shared/form_layout';
import Page from '../shared/page';
import { Empty, Face, Line, Notice, Panel, QueryState } from '../shared/parts';
import Photo from '../shared/photo';
import { HIDDEN, useRecords, useWorkspace } from '../workspace/workspace';


const steps = [['Loaded', 'Loaded'], ['OnRoad', 'On road'], ['Delivered', 'Delivered']] as const;

export default function TruckPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { base, can } = useWorkspace();
  const query = useDocument(`${base}/trucks/${id}`, toTruck);
  const entry = useRecords('entries', toEntry, { where: [['refId', '==', id ?? '']] }).data?.find((e) => e.kind === 'Truck');
  const truck = query.data;
  const cancelled = entry?.status === 'Cancelled';
  const page = (cancel?: () => void) => <Page title={`${t('Truck')} ${truck?.number ?? ''}`} subtitle={truck ? `${fullDay(truck.day)} · ${t(cancelled ? 'Cancelled' : steps[stepOf(truck)]![1]).toLowerCase()}` : undefined} back plain
    menu={[cancel && { label: t('Cancel this entry'), icon: FileText, danger: true, onClick: cancel }]}>
    {cancelled && <Notice tone="bad" title={t('This truck was cancelled.')}>{t('Stock and balances went back as before.')}</Notice>}
    <QueryState query={query} shape="details">{(found) => found ? <Detail truck={found} cancelled={cancelled} /> : <Panel><Empty icon={TruckIcon} title={t('This truck was removed.')} /></Panel>}</QueryState>
  </Page>;
  return entry && !cancelled && can('EditOld') ? <CancelEntry entry={entry} component={({ open }) => page(open)} /> : page();
}

const stepOf = (truck: Truck) => steps.findIndex(([step]) => step === truck.step);

function Detail({ truck, cancelled }: { truck: Truck; cancelled: boolean }) {
  const { t } = useLanguage();
  const { byId, everyWarehouse, can, repo, base } = useWorkspace();
  const money = truckMoney(truck);
  const { busy, error, save } = useSave();
  const at = stepOf(truck);
  const rates = can('SeeRates');
  const from = everyWarehouse.find((w) => w.id === truck.warehouseId);
  const cities = [...new Set(truck.drops.map((d) => byId.get(d.buyerId)?.city).filter(Boolean))].join(', ');
  return <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.55fr_1fr]">
    <div className="space-y-4">
      <section className="banner">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm"><bdi>{from?.city || from?.name}</bdi> → <bdi>{cities}</bdi></p>
          <span className="amount rounded-pill bg-on-accent/20 px-3 py-1.5 text-[0.8125rem]">{dayMonth(truck.day)}</span>
        </div>
        <p className="amount text-start text-4xl font-extrabold tracking-tight">{munn(truck.kg)} <span className="text-base">{t('munn')}</span></p>
        <p className="mt-0.5 text-sm">{[truck.driver && `${t('Driver')} ${truck.driver}`, truck.ownerId && byId.get(truck.ownerId)?.name].filter(Boolean).join(' · ')}</p>
        <ol className="mt-5 grid grid-cols-3 text-center text-[0.8125rem]">{steps.map(([step, label], i) => <li key={step} aria-current={i === at ? 'step' : undefined} className={`flex flex-col items-center gap-2 ${i <= at ? 'font-bold' : 'opacity-75'}`}>
          <span aria-hidden="true" className={`inline-flex size-8 items-center justify-center rounded-full ${i <= at ? 'bg-on-accent text-hero-end' : 'bg-on-accent/20'}`}>{i < at || at === 2 ? <Check /> : i === at ? <span className="size-3 rounded-full bg-hero-end" /> : null}</span>{t(label)}
        </li>)}</ol>
      </section>
      <Panel title={t('Buyers on this truck')} action={<span className="text-[0.8125rem] text-muted">{truck.drops.length} {t(plural(truck.drops.length, 'drop'))}</span>}>
        <table className="table">
          <thead><tr><th>{t('Buyer')}</th><th className="end max-tab:hidden">{t('Munn')}</th>{rates && <th className="end max-tab:hidden">{t('Rate')}</th>}<th className="end">{t('Amount')}</th></tr></thead>
          <tbody>{truck.drops.map((d) => { const buyer = byId.get(d.buyerId); return <tr key={d.buyerId}>
            <td><Link to={`/people/${d.buyerId}`} className="flex items-center gap-3"><Face name={buyer?.name ?? '?'} photo={buyer?.photo} /><span className="min-w-0"><span className="block font-semibold text-ink">{buyer?.name ?? t('Buyer')}</span><span className="sub">{buyer?.city}<span className="tab:hidden"> · {munn(d.kg)} {t('munn')}{rates && ` × ${rs(d.rate)}`}</span></span></span></Link></td>
            <td className="end max-tab:hidden"><span className="amount font-normal">{munn(d.kg)}</span></td>
            {rates && <td className="end max-tab:hidden"><span className="amount font-normal">{rs(d.rate)}</span></td>}
            <td className="end whitespace-nowrap"><span className="amount text-ink">{rates ? rs(pickupBill(d)) : HIDDEN}</span></td>
          </tr>; })}</tbody>
        </table>
      </Panel>
    </div>
    <div className="space-y-4">
      {error && <Notice tone="bad">{error}</Notice>}
      {truck.step !== 'Delivered' && !cancelled && <button className="btn btn-primary btn-large" disabled={busy} aria-busy={busy} onClick={() => save(() => repo.markDelivered(truck.id), () => toast.success(t('Marked delivered')))}><Check aria-hidden="true" />{t('Mark delivered')}</button>}
      <Panel title={t('Costs of this truck')}>
        <div className="space-y-2.5">
          <Line label={t('Sale')} value={rates ? rs(money.sale) : HIDDEN} />
          {can('SeeProfit') && <Line label={t('Sawdust cost')} value={'− ' + int(money.sawdust)} />}
          <Line label={t('Loading labour')} value={'− ' + int(truck.loadingLabour)} />
          <Line label={`${t('Truck rent')} · ${t(rentLabel[truck.rentBy])}`} value={rs(truck.rent)} />
          {truck.otherCosts.map((c, i) => <Line key={i} label={c.label} value={'− ' + int(c.amount)} />)}
          {can('SeeProfit') && <Result label={t(money.profit >= 0 ? 'Profit' : 'Loss')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} />}
        </div>
      </Panel>
      <Panel title={t('Weighbridge slips and photos')} action={<span className="text-[0.8125rem] text-muted">{truck.photos.length} {t(plural(truck.photos.length, 'photo'))}</span>}>
        {truck.photos.length > 0 && <div className="mb-3 grid grid-cols-4 gap-2">{truck.photos.map((id) => <Photo key={id} base={base} id={id} alt={t('Weighbridge slip')} className="aspect-square w-full rounded-control" />)}</div>}
        <PhotosField label={t('Add photo')} ids={[]} onChange={(ids) => void save(() => repo.addTruckPhotos(truck.id, ids))} />
      </Panel>
    </div>
  </div>;
}
