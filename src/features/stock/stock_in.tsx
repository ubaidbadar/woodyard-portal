import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Plus, Trash2 } from 'lucide-react';
import { munn, num, rs, rsMinus, rupees, today, typed } from '../../data/format';
import { advanceLeft, KG_PER_MUNN, pickupBill, rateLabel, ratePerMunn, sum, UserError, wageFor, type Cost, type Person, type Pickup } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import Costs from '../shared/add_cost';
import { DateField, Group, NumberField, PhotosField, TextField, UnitChips, weightKg, type WeightUnit } from '../shared/fields';
import Page from '../shared/page';
import { Face, Line, Panel } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import RunLayout from './run_layout';

interface Row { workshopId: string; munn: string; kg: string; rate: string; photos: string[] }

/** One collection run: the chosen labourers collect together from one or more workshops and bring it to one warehouse. */
export default function StockIn() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { warehouses, people, byId, business, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const rowFor = (id: string): Row => ({ workshopId: id, munn: '', kg: '', rate: String(ratePerMunn(byId.get(id)) ?? ''), photos: [] });
  const preset = params.get('workshop');
  const [warehouseId, setWarehouse] = useState(warehouses[0]?.id ?? '');
  const [day, setDay] = useState(today);
  const [note, setNote] = useState('');
  const [labourerIds, setLabourers] = useState<string[]>([]);
  const [unit, setUnit] = useState<WeightUnit>('Munn');
  const [rows, setRows] = useState<Row[]>(preset && byId.has(preset) ? [rowFor(preset)] : []);
  const [costs, setCosts] = useState<Cost[]>([]);
  const [slipPhotos, setSlips] = useState<string[]>([]);
  const { busy, error, errorOf, save, clear } = useSave();

  const labourers = people.filter((p) => p.type === 'Labourer' || p.extraTypes.includes('Labourer'));
  const workshops = people.filter((p) => p.type === 'Workshop');
  const pickups: Pickup[] = rows.map((r) => ({ workshopId: r.workshopId, kg: weightKg({ ...r, unit }), rate: rupees(r.rate), photos: r.photos }));
  const kg = sum(pickups, (p) => p.kg);
  const bills = sum(pickups, pickupBill);
  const wage = (id: string) => (labourerIds.length ? wageFor(byId.get(id), kg / labourerIds.length, business.kgPerMunn) : 0);
  const wages = sum(labourerIds, wage);
  const extra = sum(costs, (c) => c.amount);
  const total = bills + wages + extra;
  const money = (amount: number) => (rates ? rs(amount) : HIDDEN);
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const setRow = (i: number, part: Partial<Row>) => setRows(rows.map((row, at) => (at === i ? { ...row, ...part } : row)));

  const submit = () => save(async () => {
    if (!warehouseId) throw new UserError('Choose a warehouse', 'warehouse');
    if (!labourerIds.length) throw new UserError('Choose at least one labourer', 'labourers');
    if (!pickups.length || pickups.some((p) => p.kg <= 0 || (rates && p.rate <= 0))) throw new UserError('Fill in the workshop, weight and rate', 'pickups');
    await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos, note: note.trim() });
  }, () => {
    toast.success(`${t('Stock in')} · ${munn(kg)} munn → ${warehouse?.name ?? ''}`);
    void navigate(`/warehouses/${warehouseId}`);
  });

  /** The advance a workshop has left, or what it is owed. */
  const standing = (p: Person) => {
    const left = advanceLeft(p);
    return !can('SeeAdvance') ? p.city : left >= 0 ? `${t('Advance')} ${rs(left)}` : `${t('You owe')} ${rs(left)}`;
  };
  const summary = <Panel title={t('Check before you save')}>
    <div className="space-y-2.5">
      <Line label={t('Total weight')} value={`${munn(kg)} munn`} />
      {warehouse && <Line label={`${warehouse.name} · ${t('Stock after')}`} value={`${munn(warehouse.stockKg)} → ${munn(warehouse.stockKg + kg)}`} />}
      <Line label={t('Sawdust bills')} value={money(bills)} />
      <Line label={`${t('Labour wages')} (${labourerIds.length})`} value={money(wages)} />
      {costs.map((c, i) => <Line key={i} label={c.label} value={money(c.amount)} />)}
      <div className="border-t border-line pt-3"><Line label={t('Total cost')} value={money(total)} strong /></div>
      {can('SeeAdvance') && rates && pickups.some((p) => p.kg > 0) && <div className="space-y-1.5 rounded-control bg-tint p-3">
        {pickups.map((p) => {
          const after = advanceLeft(byId.get(p.workshopId)!) - pickupBill(p);
          return <Line key={p.workshopId} label={`${byId.get(p.workshopId)?.name} · ${t(after >= 0 ? 'Advance left' : 'You will owe')}`} value={rs(after)} tone={after < 0 ? 'bad' : undefined} />;
        })}
      </div>}
    </div>
  </Panel>;

  return <Page title={t('Stock in')} subtitle={t('Sawdust coming from workshops')} back plain>
    <RunLayout total={{ label: 'Total cost', value: money(total) }} action={t('Save stock in')} busy={busy} error={error} onEdit={clear} onSubmit={submit} summary={summary}>
      <Panel title={`1. ${t('Where and who')}`}>
        <div className="space-y-4">
          <Group label={t('To warehouse')} error={errorOf('warehouse')}><Chips wrap label={t('To warehouse')} options={warehouses.map((w) => [w.id, w.name || w.city] as const)} value={warehouseId} onChange={setWarehouse} /></Group>
          <Group label={t('Labourers who collected')} error={errorOf('labourers')}>
            <Chips wrap label={t('Labourers who collected')} options={labourerIds.map((id) => [id, byId.get(id)?.name ?? ''] as const)} value={labourerIds} onChange={(id) => setLabourers(labourerIds.filter((other) => other !== id))}>
              <PickPeople title={t('Labourers')} several people={labourers} chosen={labourerIds} onChange={setLabourers} detail={(p) => rateLabel(p) || p.city} addTo={can('EditPeople') ? '/people/new?type=Labourer' : undefined} addLabel={t('New labourer')}
                component={({ open }) => <button type="button" className="chip" onClick={open}><Plus aria-hidden="true" />{t('Choose')}</button>} />
            </Chips>
          </Group>
          <div className="grid gap-4 tab:grid-cols-[12rem_1fr]">
            <DateField label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
            <TextField label={t('Note (optional)')} placeholder={t('Anything to remember')} value={note} onText={setNote} />
          </div>
        </div>
      </Panel>
      <Panel title={`2. ${t('What they picked up')}`} action={labourerIds.length > 1 && <span className="text-sm text-muted">{t('Weight is shared equally between them.')}</span>}>
        {rows.map((row, i) => {
          const workshop = byId.get(row.workshopId)!;
          return <div key={row.workshopId} className="grid grid-cols-2 items-end gap-3 border-b border-line py-3 first:pt-0 tab:grid-cols-[minmax(0,1.6fr)_1fr_1fr_6.5rem_auto] tab:items-center">
            <div className="col-span-2 flex items-center gap-3 tab:col-span-1">
              <Face name={workshop.name} photo={workshop.photo} />
              <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{workshop.name}</span><span className="sub">{standing(workshop)}</span></span>
              <span className="tab:hidden"><PhotosField compact label={t('Slip photos')} ids={row.photos} onChange={(photos) => setRow(i, { photos })} /></span>
            </div>
            <div className={unit === 'Mixed' ? 'grid grid-cols-2 gap-2' : ''}>
              {unit !== 'Kg' && <NumberField label={t('Munn')} value={row.munn} onText={(text) => setRow(i, { munn: text })} />}
              {unit !== 'Munn' && <NumberField label={t('Kg')} value={row.kg} onText={(text) => setRow(i, { kg: text })} />}
            </div>
            {rates ? <NumberField label={t('Rate per munn')} value={row.rate} onText={(text) => setRow(i, { rate: text })} /> : <span className="hidden tab:block" />}
            <p className="tab:text-end"><span className="sub">{t('Bill')}</span><span className="amount text-ink">{money(pickupBill(pickups[i]!))}</span></p>
            <div className="flex justify-end gap-2">
              <span className="hidden tab:block"><PhotosField compact label={t('Slip photos')} ids={row.photos} onChange={(photos) => setRow(i, { photos })} /></span>
              <button type="button" className="btn btn-ghost btn-icon bad" aria-label={`${t('Remove this pick-up')}: ${workshop.name}`} onClick={() => setRows(rows.filter((_, at) => at !== i))}><Trash2 aria-hidden="true" /></button>
            </div>
          </div>;
        })}
        {errorOf('pickups') && <p role="alert" className="pt-2 text-sm text-danger-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          {rows.length < workshops.length || !workshops.length ? <PickPeople title={t('Workshops')} people={workshops.filter((w) => !rows.some((r) => r.workshopId === w.id))} chosen={[]} onChange={([id]) => id && setRows([...rows, rowFor(id)])}
            detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')} addTo={can('EditPeople') ? '/workshops/new' : undefined} addLabel={t('Add workshop')}
            component={({ open }) => <button type="button" className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t(rows.length ? 'Another workshop' : 'Choose workshop')}</button>} /> : <span />}
          <UnitChips unit={unit} onChange={(next) => {
            // Keep what was typed: 2 munn becomes 80 kg and back.
            if (next !== 'Mixed') setRows(rows.map((row) => { const all = weightKg({ ...row, unit }); return { ...row, munn: next === 'Munn' && all ? num(all / KG_PER_MUNN) : '', kg: next === 'Kg' && all ? num(all) : '' }; }));
            setUnit(next);
          }} />
        </div>
      </Panel>
      <Panel title={`3. ${t('Wages and costs')}`}>
        <div className="space-y-4">
          {labourerIds.length > 0 && rates && <div className="space-y-2">
            {labourerIds.map((id) => <Line key={id} label={`${byId.get(id)?.name} · ${t(rateLabel(byId.get(id)!) || 'No rate set')}`} value={typed(String(wage(id))) ? rsMinus(wage(id)) : 'Rs 0'} />)}
            <p className="text-sm text-muted">{t('Wages stay unpaid until you pay them.')}</p>
          </div>}
          <Costs costs={costs} onChange={setCosts} />
          <PhotosField label={t('Slip photos')} ids={slipPhotos} onChange={setSlips} />
        </div>
      </Panel>
    </RunLayout>
  </Page>;
}
