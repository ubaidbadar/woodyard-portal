import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Lock, Plus, X } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { fullDay, munn, num, plural, rs, rupees, today } from '../../data/format';
import { advanceLeft, KG_PER_MUNN, pickupBill, rateLabel, ratePerMunn, sum, wageFor, type Cost, type Person, type Pickup } from '../../data/model';
import useSave, { type Problems } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { FieldError } from '../../ui/field';
import Costs from '../shared/add_cost';
import { DateField, Group, NumberField, PhotosField, TextField, UnitChips, weightKg, type WeightUnit } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Face, Line, Notice, Panel } from '../shared/parts';
import Saved from '../records/saved';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';

interface Row { workshopId: string; munn: string; kg: string; rate: string; photos: string[] }

/** One collection run: the chosen labourers collect together from one or more workshops and bring it to one warehouse. */
export default function StockIn() {
  // "Add another" starts a fresh form.
  const [round, setRound] = useState(0);
  return <StockInForm key={round} onAgain={() => setRound(round + 1)} />;
}

function StockInForm({ onAgain }: { onAgain: () => void }) {
  const { t } = useLanguage();
  const leave = useLeave();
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
  const [saved, setSaved] = useState<string>();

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

  const problems: Problems = { warehouse: !warehouseId && 'Choose a warehouse', labourers: !labourerIds.length && 'Choose at least one labourer', pickups: !pickups.length && 'Choose at least one workshop' };
  pickups.forEach((p) => {
    problems['kg ' + p.workshopId] = p.kg <= 0 && 'Type the weight';
    problems['rate ' + p.workshopId] = rates && p.rate <= 0 && 'Type the rate';
  });
  const form = useSave(problems);
  const { errorOf, save } = form;
  const submit = () => save(async () => setSaved(await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos, note: note.trim() })), () => window.scrollTo(0, 0));

  const leftAfter = (p: Pickup) => advanceLeft(byId.get(p.workshopId)!) - pickupBill(p);
  /** The advance a workshop has left, or what it is owed. */
  const standing = (p: Person) => {
    const left = advanceLeft(p);
    return !can('SeeAdvance') ? p.city : left >= 0 ? `${t('Advance')} ${rs(left)}` : `${t('You owe')} ${rs(left)}`;
  };
  const weight = `${munn(kg)} ${t('munn')}`;
  const shops = `${pickups.length} ${t(plural(pickups.length, 'workshop'))}`;
  if (saved) return <Saved title={t('Stock in')} text={`${t('Added to')} ${warehouse?.name ?? ''}. ${t('The balances are updated.')}`} entryId={saved} again={t('Add another stock in')} onAgain={onAgain} onDone={() => leave(`/warehouses/${warehouseId}`, '/warehouses')}
    share={[`Stock in · ${fullDay(day)}`, ...pickups.map((p) => `${byId.get(p.workshopId)?.name}: ${munn(p.kg)} munn`), `Total: ${munn(kg)} munn → ${warehouse?.name ?? ''}`, `Collected by: ${labourerIds.map((id) => byId.get(id)?.name).join(', ')}`].join('\n')}>
    <Line label={t('What')} value={`${t('Stock in')} · ${shops}`} /><Line label={t('Weight')} value={weight} /><Line label={t('Warehouse')} value={warehouse?.name ?? ''} />
    <Result label={t('Total cost')} value={money(total)} />
  </Saved>;

  const summary = <>
    <Line label={t('Total weight')} value={weight} />
    {warehouse && <Line label={`${warehouse.name} · ${t('Stock after')}`} value={`${munn(warehouse.stockKg)} → ${munn(warehouse.stockKg + kg)}`} />}
    {rates && <>
      <Line label={t('Sawdust bills')} value={rs(bills)} />
      <Line label={`${t('Labour wages')} (${labourerIds.length})`} value={rs(wages)} />
    </>}
    {costs.map((c, i) => <Line key={i} label={c.label} value={rs(c.amount)} />)}
    {rates && <Result label={t('Total cost')} value={rs(total)} />}
    {can('SeeAdvance') && rates && pickups.some((p) => p.kg > 0) && <div className="space-y-1.5 rounded-control bg-tint px-3.5 py-2.5">
      {pickups.map((p) => <Line key={p.workshopId} label={`${byId.get(p.workshopId)?.name} · ${t(leftAfter(p) >= 0 ? 'Advance left' : 'You will owe')}`} value={rs(leftAfter(p))} tone={leftAfter(p) < 0 ? 'bad' : undefined} />)}
    </div>}
  </>;

  const slips = (row: Row, i: number) => <PhotosField compact label={t('Slip photos')} ids={row.photos} onChange={(photos) => setRow(i, { photos })} />;
  const remove = (row: Row) => <button type="button" className="btn btn-ghost btn-icon text-muted" aria-label={`${t('Remove this pick-up')}: ${byId.get(row.workshopId)?.name}`} title={t('Remove')} onClick={() => setRows(rows.filter((other) => other !== row))}><X aria-hidden="true" /></button>;

  return <FormLayout title={t('Stock in')} subtitle={t('Sawdust coming from workshops')} form={form} boxes={Object.keys(problems)} onSubmit={submit} action={t('Save stock in')} summary={summary}
    bar={rates ? { label: t('Total cost'), value: rs(total) } : { label: t('Total weight'), value: weight }}>
      <Panel title={`1. ${t('Where and who')}`}>
        <div className="space-y-4">
          {warehouses.length > 1 && <Group label={t('To warehouse')} error={errorOf('warehouse')}><Chips label={t('To warehouse')} options={warehouses.map((w) => [w.id, w.name || w.city] as const)} value={warehouseId} onChange={setWarehouse} /></Group>}
          <Group label={t('Labourers who collected')} error={errorOf('labourers')}>
            <Chips label={t('Labourers who collected')} options={labourerIds.map((id) => [id, byId.get(id)?.name ?? ''] as const)} value={labourerIds} onChange={(id) => setLabourers(labourerIds.filter((other) => other !== id))}>
              <PickPeople title={t('Labourers')} several people={labourers} chosen={labourerIds} onChange={setLabourers} detail={(p) => rateLabel(p) || p.city} add="Labourer"
                component={({ open }) => <button type="button" className="chip" onClick={open}><Plus aria-hidden="true" />{t('Choose')}</button>} />
            </Chips>
          </Group>
          <div className="grid gap-3 tab:grid-cols-[13rem_1fr]">
            <DateField label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
            <TextField label={t('Note (optional)')} placeholder={t('Add a note')} value={note} onText={setNote} />
          </div>
        </div>
      </Panel>
      <Panel title={`2. ${t('What they picked up')}`} action={labourerIds.length > 1 && <span className="text-[0.8125rem] text-muted">{t('Shared by all')} {labourerIds.length}</span>}>
        {!rates && <div className="mb-3"><Notice icon={Lock} title={t('Price is set by the owner.')}>{t('You only type the weight.')}</Notice></div>}
        {rows.length > 0 && <div className={`pick-table ${rates ? '' : 'pick-table-plain'}`}>
          <div className="pick-head"><span>{t('Workshop')}</span><span className="text-end">{t('Weight (munn)')}</span>{rates && <><span className="text-end">{t('Rate')}</span><span className="text-end">{t('Bill')}</span></>}<span className="text-center">{t('Slip')}</span><span /></div>
          {rows.map((row, i) => {
            const workshop = byId.get(row.workshopId)!;
            const p = pickups[i]!;
            return <div key={row.workshopId} className="pick-row">
              <div className="flex min-w-0 items-center gap-3 max-tab:col-span-2">
                <Face name={workshop.name} photo={workshop.photo} />
                <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{workshop.name}</span><span className="sub">{standing(workshop)}</span></span>
                <span className="flex tab:hidden">{slips(row, i)}{remove(row)}</span>
              </div>
              <div className={unit === 'Mixed' ? 'grid grid-cols-2 gap-1.5' : ''}>
                {unit !== 'Kg' && <NumberField className="tab:text-end" label={t('Munn')} value={row.munn} onText={(text) => setRow(i, { munn: text })} error={errorOf('kg ' + row.workshopId)} />}
                {unit !== 'Munn' && <NumberField className="tab:text-end" label={t('Kg')} value={row.kg} onText={(text) => setRow(i, { kg: text })} error={unit === 'Kg' ? errorOf('kg ' + row.workshopId) : undefined} />}
              </div>
              {rates && <NumberField className="tab:text-end" label={t('Rate per munn')} value={row.rate} onText={(text) => setRow(i, { rate: text })} error={errorOf('rate ' + row.workshopId)} />}
              {rates && <p className="flex items-baseline justify-between max-tab:col-span-2 tab:block tab:text-end"><span className="amount text-ink">{rs(pickupBill(p))}</span>
                {can('SeeAdvance') && <span className={`text-[0.8125rem] font-semibold tab:hidden ${leftAfter(p) < 0 ? 'bad' : 'text-ink'}`}>{t(leftAfter(p) >= 0 ? 'Advance left' : 'You owe')} <span className="amount">{rs(leftAfter(p))}</span></span>}</p>}
              <span className="hidden justify-self-center tab:block">{slips(row, i)}</span>
              <span className="hidden tab:block">{remove(row)}</span>
            </div>;
          })}
        </div>}
        <FieldError id="">{errorOf('pickups')}</FieldError>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          {rows.length < workshops.length || !workshops.length ? <PickPeople title={t('Workshops')} people={workshops.filter((w) => !rows.some((r) => r.workshopId === w.id))} chosen={[]} onChange={([id]) => id && setRows([...rows, rowFor(id)])}
            detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')} add="Workshop"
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
          {labourerIds.length > 0 && rates && <div className="space-y-2.5">
            {labourerIds.map((id) => <Line key={id} label={`${byId.get(id)?.name} · ${t(rateLabel(byId.get(id)!) || 'No rate set')}`} value={rs(wage(id))} />)}
            <p className="text-[0.8125rem] text-muted">{t('Wages stay unpaid until you pay them.')}</p>
          </div>}
          <Costs costs={costs} onChange={setCosts}><PhotosField label={t('Slip photos')} ids={slipPhotos} onChange={setSlips} /></Costs>
        </div>
      </Panel>
  </FormLayout>;
}
