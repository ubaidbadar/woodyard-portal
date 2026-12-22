import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, Trash2, Truck as TruckIcon } from 'lucide-react';
import { int, munn, rs, rsMinus, rupees, today, typed } from '../../data/format';
import { KG_PER_MUNN, pickupBill, ratePerMunn, rentLabel, rentShare, sum, truckMoney, UserError, type Cost, type RentBy, type TruckDrop } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import Costs from '../shared/add_cost';
import { DateField, Group, NumberField, PhotosField, TextField } from '../shared/fields';
import Page from '../shared/page';
import { Face, Line, Panel } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import RunLayout from './run_layout';

interface Row { buyerId: string; munn: string; rate: string }

/** Which warehouse, which buyers (one truck can serve several), costs, and the profit as you type. */
export default function SendTruck() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { warehouses, people, byId, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const rowFor = (id: string): Row => ({ buyerId: id, munn: '', rate: String(ratePerMunn(byId.get(id)) ?? '') });
  const preset = params.get('buyer');
  const [form, setForm] = useState({ warehouseId: warehouses[0]?.id ?? '', number: '', driver: '', ownerId: '', munn: '', loading: '', rent: '', day: today() });
  const set = (field: keyof typeof form) => (text: string) => setForm({ ...form, [field]: text });
  const [rentBy, setRentBy] = useState<RentBy>('Me');
  const [rows, setRows] = useState<Row[]>(preset && byId.has(preset) ? [rowFor(preset)] : []);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const { busy, error, errorOf, save, clear } = useSave();

  const buyers = people.filter((p) => p.type === 'Buyer' || p.extraTypes.includes('Buyer'));
  const warehouse = warehouses.find((w) => w.id === form.warehouseId);
  const kg = typed(form.munn) * KG_PER_MUNN;
  const drops: TruckDrop[] = rows.map((r) => ({ buyerId: r.buyerId, kg: typed(r.munn) * KG_PER_MUNN, rate: rupees(r.rate), receivedKg: null, paid: 0 }));
  const placed = sum(drops, (d) => d.kg);
  const truck = { kg, drops, avgCostPerMunn: warehouse?.avgCostPerMunn ?? 0, loadingLabour: rupees(form.loading), rent: rupees(form.rent), rentBy, otherCosts: costs };
  const money = truckMoney(truck);
  const profit = can('SeeProfit');
  const setRow = (i: number, part: Partial<Row>) => setRows(rows.map((row, at) => (at === i ? { ...row, ...part } : row)));

  const submit = () => save(async () => {
    if (!warehouse) throw new UserError('Choose a warehouse', 'warehouse');
    if (!form.number.trim()) throw new UserError('Type the truck number', 'number');
    if (kg <= 0) throw new UserError('Type the weight', 'kg');
    if (!drops.length || drops.some((d) => d.kg <= 0 || (rates && d.rate <= 0))) throw new UserError('Add at least one buyer, with weight and rate', 'drops');
    if (placed > kg + 0.01) throw new UserError('Buyers get more than is on the truck', 'drops');
    const saved = await repo.sendTruck({ ...truck, warehouseId: form.warehouseId, number: form.number, driver: form.driver, ownerId: form.ownerId || null, slipPhotos: photos, day: form.day });
    toast.success(`${t('Truck')} ${saved.number} · ${t('On road')}`);
    void navigate(`/trucks/${saved.id}`, { replace: true });
  });

  const summary = <Panel title={t('Profit of this truck')}>
    <div className="space-y-2.5">
      <Line label={t('Sale')} value={rates ? rs(money.sale) : HIDDEN} />
      {profit && <Line label={`${t('Sawdust cost')} (${rs(truck.avgCostPerMunn)} × ${munn(kg)})`} value={'− ' + int(money.sawdust)} />}
      <Line label={t('Loading labour')} value={'− ' + int(truck.loadingLabour)} />
      <Line label={t('Truck rent')} value={'− ' + int(rentShare(truck.rent, rentBy))} />
      {costs.map((c, i) => <Line key={i} label={c.label} value={'− ' + int(c.amount)} />)}
      {profit && <div className="border-t border-line pt-3"><Line strong label={t(money.profit >= 0 ? 'Profit' : 'Loss')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} /></div>}
      {warehouse && <Line label={`${warehouse.name} · ${t('Stock after')}`} value={`${munn(warehouse.stockKg)} → ${munn(warehouse.stockKg - kg)}`} tone={kg > warehouse.stockKg ? 'bad' : undefined} />}
    </div>
  </Panel>;

  return <Page title={t('Send truck')} subtitle={t('Selling to factories and brick kilns')} back plain>
    <RunLayout total={{ label: profit ? 'Profit' : 'Sale', value: profit ? rsMinus(money.profit) : rates ? rs(money.sale) : HIDDEN, tone: profit ? (money.profit >= 0 ? 'good' : 'bad') : undefined }}
      action={<><TruckIcon aria-hidden="true" />{t('Send truck')}</>} busy={busy} error={error} onEdit={clear} onSubmit={submit} summary={summary}>
      <Panel title={`1. ${t('Truck')}`}>
        <div className="space-y-4">
          <Group label={t('From warehouse')} error={errorOf('warehouse')}><Chips wrap label={t('From warehouse')} options={warehouses.map((w) => [w.id, `${w.name || w.city} · ${munn(w.stockKg)}`] as const)} value={form.warehouseId} onChange={set('warehouseId')} /></Group>
          <div className="grid grid-cols-2 gap-4 tab:grid-cols-3">
            <TextField className="uppercase" label={t('Truck number')} placeholder="LES-4521" value={form.number} onText={set('number')} error={errorOf('number')} required />
            <TextField label={t('Driver')} value={form.driver} onText={set('driver')} />
            <NumberField label={t('Weight on truck (munn)')} value={form.munn} onText={set('munn')} error={errorOf('kg')} required />
            <Select label={t('Truck owner')} value={form.ownerId} options={[{ value: '', label: t('None') }, ...people.filter((p) => p.type === 'TruckOwner').map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => set('ownerId')(event.target.value)} />
            <DateField label={t('Date')} value={form.day} onText={set('day')} error={errorOf('day')} />
          </div>
          <PhotosField label={t('Weighbridge slip')} ids={photos} onChange={setPhotos} />
        </div>
      </Panel>
      <Panel title={`2. ${t('Buyers')}`} action={<span className={`text-sm font-semibold ${placed === kg && kg > 0 ? 'good' : placed > kg ? 'bad' : 'text-muted'}`}><span className="amount">{munn(placed)} / {munn(kg)}</span> {t('munn placed')}</span>}>
        {rows.map((row, i) => {
          const buyer = byId.get(row.buyerId)!;
          return <div key={row.buyerId} className="grid grid-cols-2 items-end gap-3 border-b border-line py-3 first:pt-0 tab:grid-cols-[minmax(0,1.6fr)_1fr_1fr_6.5rem_auto] tab:items-center">
            <div className="col-span-2 flex items-center gap-3 tab:col-span-1"><Face name={buyer.name} photo={buyer.photo} /><span className="min-w-0"><span className="block font-bold text-ink">{buyer.name}</span><span className="sub">{can('SeeBuyerBalances') && buyer.balance > 0 ? `${t('Owes you')} ${rs(buyer.balance)}` : buyer.city}</span></span></div>
            <NumberField label={t('Weight (munn)')} value={row.munn} onText={(text) => setRow(i, { munn: text })} />
            {rates ? <NumberField label={t('Rate')} value={row.rate} onText={(text) => setRow(i, { rate: text })} /> : <span className="hidden tab:block" />}
            <p className="tab:text-end"><span className="sub">{t('Amount')}</span><span className="amount text-ink">{rates ? rs(pickupBill(drops[i]!)) : HIDDEN}</span></p>
            <button type="button" className="btn btn-ghost btn-icon bad justify-self-end" aria-label={`${t('Remove')}: ${buyer.name}`} onClick={() => setRows(rows.filter((_, at) => at !== i))}><Trash2 aria-hidden="true" /></button>
          </div>;
        })}
        {errorOf('drops') && <p role="alert" className="pt-2 text-sm text-danger-600">{error}</p>}
        <div className="pt-3">
          <PickPeople title={t('Buyers')} people={buyers.filter((b) => !rows.some((r) => r.buyerId === b.id))} chosen={[]} onChange={([id]) => id && setRows([...rows, { ...rowFor(id), munn: kg > placed ? munn(kg - placed) : '' }])}
            detail={(p) => p.city} addTo={can('EditPeople') ? '/people/new?type=Buyer' : undefined} addLabel={t('Add person')}
            component={({ open }) => <button type="button" className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t(rows.length ? 'Another buyer' : 'Add buyer')}</button>} />
        </div>
      </Panel>
      <Panel title={`3. ${t('Costs')}`}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <NumberField label={t('Loading labour')} value={form.loading} onText={set('loading')} />
            <NumberField label={t('Truck rent')} value={form.rent} onText={set('rent')} />
          </div>
          <Group label={t('Rent paid by')}><Chips wrap label={t('Rent paid by')} options={(['Me', 'Buyer', 'Shared'] as const).map((by) => [by, t(rentLabel[by])] as const)} value={rentBy} onChange={setRentBy} /></Group>
          <Costs costs={costs} onChange={setCosts} />
        </div>
      </Panel>
    </RunLayout>
  </Page>;
}
