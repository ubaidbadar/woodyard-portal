import { Link, useParams } from 'react-router';
import { Check, Truck as TruckIcon } from 'lucide-react';
import { fullDay, int, munn, rs } from '../../data/format';
import { pickupBill, rentLabel, truckMoney, type Truck } from '../../data/model';
import { toTruck } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { PhotosField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Line, Notice, Panel, QueryState } from '../shared/parts';
import Photo from '../shared/photo';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

const steps = [['Loaded', 'Loaded'], ['OnRoad', 'On road'], ['Delivered', 'Delivered']] as const;

export default function TruckPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { base } = useWorkspace();
  const query = useDocument(`${base}/trucks/${id}`, toTruck);
  return <Page title={`${t('Truck')} ${query.data?.number ?? ''}`} subtitle={query.data ? fullDay(query.data.day) : undefined} back>
    <QueryState query={query}>{(truck) => truck ? <Detail truck={truck} /> : <Empty icon={TruckIcon} title={t('This truck was removed.')} />}</QueryState>
  </Page>;
}

function Detail({ truck }: { truck: Truck }) {
  const { t } = useLanguage();
  const { byId, warehouses, can, repo, base } = useWorkspace();
  const money = truckMoney(truck);
  const { busy, error, save } = useSave();
  const at = steps.findIndex(([step]) => step === truck.step);
  const rates = can('SeeRates');
  return <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.35fr_1fr]">
    <div className="space-y-4">
      <section className="banner space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-sm">{warehouses.find((w) => w.id === truck.warehouseId)?.name} → {[...new Set(truck.drops.map((d) => byId.get(d.buyerId)?.city).filter(Boolean))].join(', ')}</p>
            <p className="amount text-start text-4xl font-extrabold">{munn(truck.kg)} <span className="text-base">{t('munn')}</span></p></div>
          <p className="text-sm">{[truck.driver, truck.ownerId && byId.get(truck.ownerId)?.name].filter(Boolean).join(' · ')}</p>
        </div>
        <ol className="grid grid-cols-3 gap-1.5 text-sm">{steps.map(([step, label], i) => <li key={step} aria-current={i === at ? 'step' : undefined} className={i <= at ? 'font-bold' : 'opacity-70'}><span aria-hidden="true" className={`mb-1.5 block h-1.5 rounded-pill ${i <= at ? 'bg-on-accent' : 'bg-on-accent/30'}`} />{t(label)}</li>)}</ol>
      </section>
      <Panel title={t('Buyers on this truck')}>
        {truck.drops.map((d) => <Link key={d.buyerId} to={`/people/${d.buyerId}`} className="row">
          <Face name={byId.get(d.buyerId)?.name ?? '?'} photo={byId.get(d.buyerId)?.photo} />
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{byId.get(d.buyerId)?.name ?? t('Buyer')}</span><span className="sub">{munn(d.kg)} {t('munn')}{rates && ` × ${rs(d.rate)}`}</span></span>
          <span className="amount text-ink">{rates ? rs(pickupBill(d)) : HIDDEN}</span>
        </Link>)}
      </Panel>
    </div>
    <div className="space-y-4">
      <Panel title={t('Costs of this truck')}>
        <div className="space-y-2.5">
          <Line label={t('Sale')} value={rates ? rs(money.sale) : HIDDEN} />
          {can('SeeProfit') && <Line label={t('Sawdust cost')} value={'− ' + int(money.sawdust)} />}
          <Line label={t('Loading labour')} value={'− ' + int(truck.loadingLabour)} />
          <Line label={`${t('Truck rent')} · ${t(rentLabel[truck.rentBy])}`} value={rs(truck.rent)} />
          {truck.otherCosts.map((c, i) => <Line key={i} label={c.label} value={'− ' + int(c.amount)} />)}
          {can('SeeProfit') && <div className="border-t border-line pt-3"><Line strong label={t(money.profit >= 0 ? 'Profit' : 'Loss')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} /></div>}
        </div>
      </Panel>
      <Panel title={t('Slip photos')}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">{truck.photos.map((id) => <Photo key={id} base={base} id={id} alt={t('Weighbridge slip')} className="size-24 rounded-control" />)}</div>
          <PhotosField label={t('Add photo')} ids={[]} onChange={(ids) => void save(() => repo.addTruckPhotos(truck.id, ids))} />
        </div>
      </Panel>
      {error && <Notice tone="bad">{error}</Notice>}
      {truck.step !== 'Delivered' && <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(() => repo.markDelivered(truck.id))}><Check aria-hidden="true" />{t('Mark delivered')}</button>}
    </div>
  </div>;
}
