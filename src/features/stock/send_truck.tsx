import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, Truck as TruckIcon, X, TriangleAlert } from 'lucide-react';
import { int, munn, rs, rupees, today, typed } from '../../data/format';
import { KG_PER_MUNN, pickupBill, ratePerMunn, rentLabel, rentShare, sum, truckMoney, type Cost, type RentBy, type TruckDrop } from '../../data/model';
import useSave, { type Problems } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import { FieldError } from '../../ui/field';
import Costs from '../shared/add_cost';
import { DateField, Group, NumberField, PhotosField, TextField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Face, Line, Notice, Panel } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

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
  const [box, setBox] = useState({ warehouseId: warehouses[0]?.id ?? '', number: '', driver: '', ownerId: '', munn: '', loading: '', rent: '', day: today() });
  const set = (field: keyof typeof box) => (text: string) => setBox({ ...box, [field]: text });
  const [rentBy, setRentBy] = useState<RentBy>('Me');
  const [rows, setRows] = useState<Row[]>(preset && byId.has(preset) ? [rowFor(preset)] : []);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);

  const buyers = people.filter((p) => p.type === 'Buyer' || p.extraTypes.includes('Buyer'));
  const warehouse = warehouses.find((w) => w.id === box.warehouseId);
  const kg = typed(box.munn) * KG_PER_MUNN;
  const drops: TruckDrop[] = rows.map((r) => ({ buyerId: r.buyerId, kg: typed(r.munn) * KG_PER_MUNN, rate: rupees(r.rate), receivedKg: null, paid: 0 }));
  const placed = sum(drops, (d) => d.kg);
  const truck = { kg, drops, avgCostPerMunn: warehouse?.avgCostPerMunn ?? 0, loadingLabour: rupees(box.loading), rent: rupees(box.rent), rentBy, otherCosts: costs };
  const money = truckMoney(truck);
  const profit = can('SeeProfit');
  const setRow = (i: number, part: Partial<Row>) => setRows(rows.map((row, at) => (at === i ? { ...row, ...part } : row)));

  const problems: Problems = {
    warehouse: !warehouse && 'Choose a warehouse', number: !box.number.trim() && 'Type the truck number',
    kg: kg <= 0 ? 'Type the weight' : warehouse && kg > warehouse.stockKg && 'There is not that much in this warehouse.',
    drops: !drops.length ? 'Choose at least one buyer' : placed > kg + 0.01 && 'Buyers get more than is on the truck',
  };
  drops.forEach((d) => {
    problems['kg ' + d.buyerId] = d.kg <= 0 && 'Type the weight';
    problems['rate ' + d.buyerId] = rates && d.rate <= 0 && 'Type the rate';
  });
  const form = useSave(problems);
  const { errorOf, save } = form;
  const submit = () => save(async () => {
    const saved = await repo.sendTruck({ ...truck, warehouseId: box.warehouseId, number: box.number, driver: box.driver, ownerId: box.ownerId || null, slipPhotos: photos, day: box.day });
    toast.success(`${t('Truck')} ${saved.number} · ${t('On road')}`);
    void navigate(`/trucks/${saved.id}`, { replace: true });
  });

  const summary = <>
    <Line label={t('Sale')} value={rates ? rs(money.sale) : HIDDEN} />
    {profit && <Line label={`${t('Sawdust cost')} (${rs(truck.avgCostPerMunn)} × ${munn(kg)})`} value={'− ' + int(money.sawdust)} />}
    <Line label={t('Loading labour')} value={'− ' + int(truck.loadingLabour)} />
    <Line label={t('Truck rent')} value={'− ' + int(rentShare(truck.rent, rentBy))} />
    {costs.map((c, i) => <Line key={i} label={c.label} value={'− ' + int(c.amount)} />)}
    {profit && <Result label={t(money.profit >= 0 ? 'Profit' : 'Loss')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} />}
    {warehouse && <Line label={`${warehouse.name} · ${t('Stock after')}`} value={`${munn(warehouse.stockKg)} → ${munn(warehouse.stockKg - kg)}`} tone={kg > warehouse.stockKg ? 'bad' : undefined} />}
  </>;
  const remove = (row: Row) => <button type="button" className="btn btn-ghost btn-icon text-muted" aria-label={`${t('Remove')}: ${byId.get(row.buyerId)?.name}`} title={t('Remove')} onClick={() => setRows(rows.filter((other) => other !== row))}><X aria-hidden="true" /></button>;

  return <FormLayout title={t('Send truck')} subtitle={t('Selling to factories and brick kilns')} form={form} boxes={Object.keys(problems)} onSubmit={submit} action={<><TruckIcon aria-hidden="true" />{t('Send truck')}</>}
    summary={summary} summaryTitle="Profit of this truck"
    bar={profit ? { label: t(money.profit >= 0 ? 'Profit' : 'Loss'), value: rs(money.profit), tone: money.profit >= 0 ? 'good' : 'bad' } : { label: t('Sale'), value: rates ? rs(money.sale) : HIDDEN }}>
      <Panel title={`1. ${t('Truck')}`}>
        <div className="space-y-4">
          {warehouses.length > 1 && <Group label={t('From warehouse')} error={errorOf('warehouse')}><Chips label={t('From warehouse')} options={warehouses.map((w) => [w.id, `${w.name || w.city} · ${munn(w.stockKg)}`] as const)} value={box.warehouseId} onChange={set('warehouseId')} /></Group>}
          <div className="grid grid-cols-2 items-start gap-3 tab:grid-cols-3">
            <TextField className="uppercase" label={t('Truck number')} placeholder="LES-4521" value={box.number} onText={set('number')} error={errorOf('number')} required />
            <TextField label={t('Driver')} value={box.driver} onText={set('driver')} />
            <NumberField label={t('Weight (munn)')} value={box.munn} onText={set('munn')} error={errorOf('kg')} required />
            <Select label={t('Truck owner')} value={box.ownerId} options={[{ value: '', label: t('None') }, ...people.filter((p) => p.type === 'TruckOwner').map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => set('ownerId')(event.target.value)} />
            <DateField label={t('Date')} value={box.day} onText={set('day')} error={errorOf('day')} />
          </div>
          <PhotosField label={t('Weighbridge slip')} ids={photos} onChange={setPhotos} />
        </div>
      </Panel>
      <Panel title={`2. ${t('Buyers')}`} action={<span className={`text-sm font-semibold ${placed === kg && kg > 0 ? 'good' : placed > kg ? 'bad' : 'text-muted'}`}><span className="amount">{munn(placed)} / {munn(kg)}</span> {t('munn placed')}</span>}>
        {rows.length > 0 && <div className={`pick-table pick-table-truck ${rates ? '' : 'pick-table-plain'}`}>
          <div className="pick-head"><span>{t('Buyer')}</span><span className="text-end">{t('Weight (munn)')}</span>{rates && <><span className="text-end">{t('Rate')}</span><span className="text-end">{t('Amount')}</span></>}<span /></div>
          {rows.map((row, i) => {
            const buyer = byId.get(row.buyerId)!;
            return <div key={row.buyerId} className="pick-row">
              <div className="flex min-w-0 items-center gap-3 max-tab:col-span-2"><Face name={buyer.name} photo={buyer.photo} /><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{buyer.name}</span><span className="sub">{can('SeeBuyerBalances') && buyer.balance > 0 ? `${t('Owes you')} ${rs(buyer.balance)}` : buyer.city}</span></span><span className="tab:hidden">{remove(row)}</span></div>
              <NumberField className="tab:text-end" label={t('Weight (munn)')} value={row.munn} onText={(text) => setRow(i, { munn: text })} error={errorOf('kg ' + row.buyerId)} />
              {rates && <NumberField className="tab:text-end" label={t('Rate')} value={row.rate} onText={(text) => setRow(i, { rate: text })} error={errorOf('rate ' + row.buyerId)} />}
              {rates && <p className="flex items-baseline justify-between max-tab:col-span-2 tab:block tab:text-end"><span className="text-[0.8125rem] text-muted tab:hidden">{t('Amount')}</span><span className="amount text-ink">{rs(pickupBill(drops[i]!))}</span></p>}
              <span className="hidden tab:block">{remove(row)}</span>
            </div>;
          })}
          {rows.length > 1 && rates && <div className="flex items-baseline justify-between border-t border-border pt-3 font-bold text-ink"><span>{t('Total')}</span><span><span className="amount">{munn(placed)}</span> {t('munn')} · <span className="amount">{rs(money.sale)}</span></span></div>}
        </div>}
        <FieldError id="">{errorOf('drops')}</FieldError>
        <div className="pt-3">
          {drops.length > 0 && kg - placed > 0.01 && <Notice tone="wait" icon={TriangleAlert} title={`${munn(kg - placed)} ${t('munn has no buyer yet.')}`}>{t('It still leaves the warehouse with the truck. Give it to a buyer, or lower the weight.')}</Notice>}
          <PickPeople title={t('Buyers')} people={buyers.filter((b) => !rows.some((r) => r.buyerId === b.id))} chosen={[]} onChange={([id]) => id && setRows([...rows, { ...rowFor(id), munn: kg > placed ? munn(kg - placed) : '' }])}
            detail={(p) => p.city} add="Buyer"
            component={({ open }) => <button type="button" className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t(rows.length ? 'Another buyer' : 'Add buyer')}</button>} />
        </div>
      </Panel>
      <Panel title={`3. ${t('Costs')}`}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={t('Loading labour')} value={box.loading} onText={set('loading')} />
            <NumberField label={t('Truck rent')} value={box.rent} onText={set('rent')} />
          </div>
          <Costs costs={costs} onChange={setCosts}><Group label={t('Rent paid by')}><Chips label={t('Rent paid by')} options={(['Me', 'Buyer', 'Shared'] as const).map((by) => [by, t(rentLabel[by])] as const)} value={rentBy} onChange={setRentBy} /></Group></Costs>
        </div>
      </Panel>
  </FormLayout>;
}
