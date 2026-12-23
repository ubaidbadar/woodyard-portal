import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Lock, Plus, X } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { fullDay, munn, num, plural, rs, rupees, today } from '../../data/format';
import { advanceLeft, cashPaid, isDirect, KG_PER_MUNN, onAccount, pickupBill, rateLabel, ratePerMunn, sourceName, sum, wageFor, type Cost, type Person, type Pickup } from '../../data/model';
import useSave, { type Problems } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { FieldError } from '../../ui/field';
import Costs from '../shared/add_cost';
import { DateField, Group, PhotosField, TextField, UnitChips, weightKg, type WeightUnit } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Notice, Panel } from '../shared/parts';
import Saved from '../records/saved';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import PurchaseRow, { type Purchase } from './purchase_row';

let cashRows = 0;
/** A cash purchase is paid on the spot unless they choose otherwise; a workshop's bill goes on its account. */
const newRow = (workshop?: Person): Purchase => ({
  id: workshop?.id ?? `cash-${++cashRows}`, workshop, seller: '', phone: '', munn: '', kg: '', rate: String(ratePerMunn(workshop) ?? ''), pay: workshop ? 'Account' : 'Cash', part: '', photos: [],
});
const toPickup = (r: Purchase, unit: WeightUnit): Pickup => ({
  workshopId: r.workshop?.id ?? '', kg: weightKg({ ...r, unit }), rate: rupees(r.rate), photos: r.photos,
  ...(!r.workshop && { seller: r.seller.trim(), ...(r.pay !== 'Cash' && { sellerPhone: r.phone.trim() }) }),
  ...(r.pay === 'Cash' && { paidCash: true }), ...(r.pay === 'Part' && { paidPart: rupees(r.part) }),
});

/** Sawdust bought for one warehouse, from workshops or as cash purchases, with the labourers who collected it, if any. */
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
  const preset = byId.get(params.get('workshop') ?? '');
  const [warehouseId, setWarehouse] = useState(warehouses[0]?.id ?? '');
  const [day, setDay] = useState(today);
  const [note, setNote] = useState('');
  const [labourerIds, setLabourers] = useState<string[]>([]);
  const [unit, setUnit] = useState<WeightUnit>('Munn');
  const [typedRows, setRows] = useState<Purchase[]>(() => (preset ? [newRow(preset)] : []));
  const [costs, setCosts] = useState<Cost[]>([]);
  const [slipPhotos, setSlips] = useState<string[]>([]);
  const [saved, setSaved] = useState<string>();

  // The workshops as they are now: a payment saved on another phone changes the advance shown here.
  const rows = typedRows.map((row) => ({ ...row, workshop: row.workshop && (byId.get(row.id) ?? row.workshop) }));
  const labourers = people.filter((p) => p.type === 'Labourer' || p.extraTypes.includes('Labourer'));
  const workshops = people.filter((p) => p.type === 'Workshop');
  const freeWorkshops = workshops.filter((w) => !rows.some((r) => r.id === w.id));
  const pickups = rows.map((r) => toPickup(r, unit));
  const kg = sum(pickups, (p) => p.kg);
  const bills = sum(pickups, pickupBill);
  const wage = (id: string) => (labourerIds.length ? wageFor(byId.get(id), kg / labourerIds.length, business.kgPerMunn) : 0);
  const wages = sum(labourerIds, wage);
  const extra = sum(costs, (c) => c.amount);
  const total = bills + wages + extra;
  const money = (amount: number) => (rates ? rs(amount) : HIDDEN);
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const setRow = (id: string, part: Partial<Purchase>) => setRows(rows.map((row) => (row.id === id ? { ...row, ...part } : row)));

  const problems: Problems = { warehouse: !warehouseId && 'Choose a warehouse', pickups: !pickups.length && 'Choose a workshop or a cash purchase' };
  rows.forEach((row, i) => {
    const p = pickups[i]!;
    problems['seller ' + row.id] = !row.workshop && row.pay !== 'Cash' && !p.seller && "Type the seller's name";
    problems['kg ' + row.id] = p.kg <= 0 && 'Type the weight';
    problems['rate ' + row.id] = rates && p.rate <= 0 && 'Type the rate';
    problems['part ' + row.id] = p.paidPart !== undefined && (p.paidPart <= 0 ? 'Type how much you paid now' : pickupBill(p) > 0 && p.paidPart >= pickupBill(p) && 'It must be less than the bill');
  });
  const form = useSave(problems);
  const { errorOf, save } = form;
  const submit = () => save(async () => setSaved(await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos, note: note.trim() })), () => window.scrollTo(0, 0));

  const cashNow = sum(pickups, cashPaid);
  const owedLater = sum(pickups.filter(isDirect), onAccount);
  const weight = `${munn(kg)} ${t('munn')}`;
  const shops = pickups.filter((p) => !isDirect(p)).length;
  const direct = pickups.length - shops;
  const what = [shops > 0 && `${shops} ${t(plural(shops, 'workshop'))}`, direct > 0 && `${direct} ${t(plural(direct, 'cash purchase'))}`].filter(Boolean).join(' · ');
  if (saved) return <Saved title={t('Stock in')} text={`${t('Added to')} ${warehouse?.name ?? ''}. ${t('The balances are updated.')}`} entryId={saved} again={t('Add another stock in')} onAgain={onAgain} onDone={() => leave(`/warehouses/${warehouseId}`, '/warehouses')}
    share={[`Stock in · ${fullDay(day)}`, ...pickups.map((p) => `${sourceName(p, byId)}: ${munn(p.kg)} munn`), `Total: ${munn(kg)} munn → ${warehouse?.name ?? ''}`, ...(labourerIds.length ? [`Collected by: ${labourerIds.map((id) => byId.get(id)?.name).join(', ')}`] : [])].join('\n')}>
    <Line label={t('What')} value={what} /><Line label={t('Weight')} value={weight} /><Line label={t('Warehouse')} value={warehouse?.name ?? ''} />
    <Result label={t('Total cost')} value={money(total)} />
  </Saved>;

  /** Workshops whose account this changes, with what it leaves. */
  const onAccounts = rows.flatMap(({ workshop }, i) => (workshop && onAccount(pickups[i]!) > 0 ? [{ workshop, left: advanceLeft(workshop) - onAccount(pickups[i]!) }] : []));
  const summary = <>
    <Line label={t('Total weight')} value={weight} />
    {warehouse && <Line label={`${warehouse.name} · ${t('Stock after')}`} value={`${munn(warehouse.stockKg)} → ${munn(warehouse.stockKg + kg)}`} />}
    {rates && <>
      <Line label={t('Sawdust bills')} value={rs(bills)} />
      {cashNow > 0 && <Line label={t('Paid in cash now')} value={rs(cashNow)} />}
      {owedLater > 0 && <Line label={t('To pay later')} value={rs(owedLater)} tone="bad" />}
      {labourerIds.length > 0 && <Line label={`${t('Labour wages')} (${labourerIds.length})`} value={rs(wages)} />}
    </>}
    {costs.map((c, i) => <Line key={i} label={c.label} value={rs(c.amount)} />)}
    {rates && <Result label={t('Total cost')} value={rs(total)} />}
    {can('SeeAdvance') && rates && onAccounts.length > 0 && <div className="space-y-1.5 rounded-control bg-tint px-3.5 py-2.5">
      {onAccounts.map(({ workshop, left }) => <Line key={workshop.id} label={`${workshop.name} · ${t(left >= 0 ? 'Advance left' : 'You will owe')}`} value={rs(left)} tone={left < 0 ? 'bad' : undefined} />)}
    </div>}
  </>;

  const remove = (row: Purchase) => <button type="button" className="btn btn-ghost btn-icon text-muted" aria-label={`${t('Remove this pick-up')}: ${row.workshop?.name ?? (row.seller || t('Cash purchase'))}`} title={t('Remove')} onClick={() => setRows(rows.filter((other) => other.id !== row.id))}><X aria-hidden="true" /></button>;

  return <FormLayout title={t('Stock in')} subtitle={t('Sawdust bought and brought to warehouse')} form={form} boxes={Object.keys(problems)} onSubmit={submit} action={t('Save stock in')} summary={summary}
    bar={rates ? { label: t('Total cost'), value: rs(total) } : { label: t('Total weight'), value: weight }}>
      <Panel title={`1. ${t('Where and who')}`}>
        <div className="space-y-4">
          {warehouses.length > 1 && <Group label={t('To warehouse')} error={errorOf('warehouse')}><Chips label={t('To warehouse')} options={warehouses.map((w) => [w.id, w.name || w.city] as const)} value={warehouseId} onChange={setWarehouse} /></Group>}
          <Group label={t('Labourers who collected (optional)')}>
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
      <Panel title={`2. ${t('What you bought')}`} action={labourerIds.length > 1 && <span className="text-[0.8125rem] text-muted">{t('Shared by all')} {labourerIds.length}</span>}>
        {!rates && <div className="mb-3"><Notice icon={Lock} title={t('Price is set by the owner.')}>{t('You only type the weight.')}</Notice></div>}
        {rows.length > 0 && <div className={`pick-table ${rates ? '' : 'pick-table-plain'}`}>
          <div className="pick-head"><span>{t('Bought from')}</span><span className="text-end">{t('Weight (munn)')}</span>{rates && <><span className="text-end">{t('Rate')}</span><span className="text-end">{t('Bill')}</span></>}<span className="text-center">{t('Slip')}</span><span /></div>
          {rows.map((row, i) => <PurchaseRow key={row.id} row={row} pickup={pickups[i]!} unit={unit} onChange={(part) => setRow(row.id, part)} errorOf={errorOf} remove={remove(row)} />)}
        </div>}
        <FieldError id="">{errorOf('pickups')}</FieldError>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
          <div className="flex flex-wrap gap-2.5">
            {(freeWorkshops.length > 0 || !workshops.length) && <PickPeople title={t('Workshops')} people={freeWorkshops} chosen={[]} onChange={([id]) => { const workshop = byId.get(id ?? ''); if (workshop) setRows([...rows, newRow(workshop)]); }}
              detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')} add="Workshop"
              component={({ open }) => <button type="button" className="btn btn-outline" onClick={open}><Plus aria-hidden="true" />{t(shops ? 'Another workshop' : 'Choose workshop')}</button>} />}
            {/* It has no usual rate, so only someone who may see rates can type one. */}
            {rates && <button type="button" className="btn btn-outline" onClick={() => setRows([...rows, newRow()])}><Plus aria-hidden="true" />{t('Cash purchase')}</button>}
          </div>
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
