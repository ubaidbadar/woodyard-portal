import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banknote, ChevronDown, Lock, Plus } from 'lucide-react';
import { fullDay, munn, num, plural, rs, rupees, today } from '../../data/format';
import { lastLabourers, mostUsedFirst, startWorkshops } from '../../data/habits';
import { isDirect, pickupBill, sourceName, sum, wageFor, type Entry } from '../../data/model';
import useLeave from '../../hooks/useLeave';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, DropdownMenu } from '../../ui';
import Saved from '../records/saved';
import { DateField, Group, UnitChips, type WeightUnit } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Line, Notice, Panel } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import LabourerChips from './labourer_chips';
import MoreDetails, { noDetails } from './more_details';
import PurchaseRow from './purchase_row';
import { inUnit, newRow, rowProblems, toPickup, type Purchase } from './stock_rows';
import TotalLines from './total_lines';
import useStockHistory from './useStockHistory';

/** Long enough to notice a wrong tap. */
const UNDO_TIME = 6000;

/**
 * Sawdust bought for one warehouse, with the labourers who collected it. The usual things are already chosen from the
 * last stock ins, so most days only the weights are typed: one page, one save.
 */
export default function StockIn() {
  const { t } = useLanguage();
  // "Add another" starts a fresh form.
  const [round, setRound] = useState(0);
  const runs = useStockHistory();
  if (!runs) return <Page title={t('Stock in')} back plain><Loading /></Page>;
  return <StockInForm key={round} runs={runs} onAgain={() => setRound(round + 1)} />;
}

function StockInForm({ runs, onAgain }: { runs: Entry[]; onAgain: () => void }) {
  const { t } = useLanguage();
  const leave = useLeave();
  const [params] = useSearchParams();
  const { warehouses, people, byId, business, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const labourers = mostUsedFirst(people.filter((p) => p.type === 'Labourer' || p.extraTypes.includes('Labourer')), runs.flatMap((run) => run.labourerIds));
  const workshops = people.filter((p) => p.type === 'Workshop');

  const [warehouseId, setWarehouse] = useState(warehouses[0]?.id ?? '');
  const [day, setDay] = useState(today);
  const [unit, setUnit] = useState<WeightUnit>('Kg');
  const [rows, setRows] = useState<Purchase[]>(() => startWorkshops(runs, workshops, params.get('workshop') ?? undefined).map(newRow));
  const [last] = useState(() => lastLabourers(runs, labourers));
  const [labourerIds, setLabourers] = useState(last);
  const [details, setDetails] = useState(noDetails);
  const [added, setAdded] = useState('');
  const [removed, setRemoved] = useState<{ row: Purchase; at: number; name: string }>();
  const [saved, setSaved] = useState<string>();

  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => setRemoved(undefined), UNDO_TIME);
    return () => window.clearTimeout(timer);
  }, [removed]);

  // Workshops are looked up as they are now: a payment saved on another phone changes the advance shown here.
  const all = rows.map((row) => toPickup(row, unit, byId.get(row.id)));
  // A row without a weight is not saved.
  const filled = rows.filter((_, i) => all[i]!.kg > 0);
  const pickups = all.filter((p) => p.kg > 0);
  const kg = sum(pickups, (p) => p.kg);
  const bills = sum(pickups, pickupBill);
  const wages = labourerIds.map((id) => wageFor(byId.get(id), kg / labourerIds.length, business.kgPerMunn));
  const rent = rupees(details.rent);
  const costs = [...(rent > 0 ? [{ label: 'Loader rickshaw rent', amount: rent }] : []), ...details.costs];
  const total = bills + sum(wages, (w) => w) + sum(costs, (c) => c.amount);
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const weight = unit === 'Kg' ? `${num(kg)} ${t('kg')}` : `${munn(kg)} ${t('munn')}`;

  const form = useSave({ warehouse: !warehouseId && 'Choose a warehouse' });
  const { errorOf, save, clear } = form;
  const unclear = filled.find((row) => Object.values(rowProblems(row, toPickup(row, unit, byId.get(row.id)), rates)).some(Boolean));
  const submit = () => {
    if (!pickups.length) return;
    // A missing rate or payment opens its own sheet, which says what is wrong.
    if (unclear) return document.querySelector<HTMLButtonElement>(`[data-rate="${unclear.id}"]`)?.click();
    void save(async () => setSaved(await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos: details.photos, note: details.note.trim() })), () => window.scrollTo(0, 0));
  };

  if (saved) {
    const shops = pickups.filter((p) => !isDirect(p)).length;
    const direct = pickups.length - shops;
    const what = [shops > 0 && `${shops} ${t(plural(shops, 'workshop'))}`, direct > 0 && `${direct} ${t(plural(direct, 'cash purchase'))}`].filter(Boolean).join(' · ');
    return <Saved title={t('Stock in')} text={`${t('Added to')} ${warehouse?.name ?? ''}. ${t('The balances are updated.')}`} entryId={saved} again={t('Add another stock in')} onAgain={onAgain} onDone={() => leave(`/warehouses/${warehouseId}`, '/warehouses')}
      share={[`Stock in · ${fullDay(day)}`, ...pickups.map((p) => `${sourceName(p, byId)}: ${munn(p.kg)} munn`), `Total: ${munn(kg)} munn → ${warehouse?.name ?? ''}`, ...(labourerIds.length ? [`Collected by: ${labourerIds.map((id) => byId.get(id)?.name).join(', ')}`] : [])].join('\n')}>
      <Line label={t('What')} value={what} /><Line label={t('Weight')} value={weight} /><Line label={t('Warehouse')} value={warehouse?.name ?? ''} />
      <Result label={t('Total cost')} value={rates ? rs(total) : HIDDEN} />
    </Saved>;
  }

  const add = (row: Purchase) => { setRows([...rows, row]); setAdded(row.id); clear(); };
  const remove = (row: Purchase, name: string) => { setRemoved({ row, at: rows.indexOf(row), name }); setRows(rows.filter((other) => other.id !== row.id)); };
  const undo = () => { if (removed) setRows([...rows.slice(0, removed.at), removed.row, ...rows.slice(removed.at)]); setRemoved(undefined); };
  const free = workshops.filter((w) => !rows.some((row) => row.id === w.id));
  // Two warehouses in one city need their full names.
  const short = (w: (typeof warehouses)[number]) => (warehouses.filter((other) => other.city === w.city).length > 1 ? w.name : w.city) || w.name;
  const money = <TotalLines pickups={pickups} people={byId} wages={wages} costs={costs} total={total} />;
  const picker = (component: (tools: { open: () => void }) => React.ReactNode) => <PickPeople title={t('Choose workshop')} people={free} chosen={[]} add="Workshop" component={component}
    onChange={([id]) => { if (id) add(newRow(id)); }} detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')}
    // A cash purchase has no usual rate, so only someone who may see rates can record one.
    extra={rates ? { title: t('Bought with cash'), detail: t('Not from a workshop'), icon: Banknote, onPick: () => add(newRow()) } : undefined} />;

  return <FormLayout title={t('Stock in')} form={form} boxes={['warehouse', 'day']} onSubmit={submit} off={!pickups.length}
    action={!pickups.length ? t('Type a weight to save') : unclear && rates && toPickup(unclear, unit, byId.get(unclear.id)).rate <= 0 ? t('Add rate') : t('Save')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
      {warehouses.length > 1 && <DropdownMenu items={warehouses.map((w) => ({ label: w.name || w.city, onClick: () => setWarehouse(w.id) }))}
        trigger={<button type="button" className="inline-flex min-h-11 cursor-pointer items-center gap-1 font-semibold whitespace-nowrap text-ink" aria-label={`${t('To warehouse')}: ${warehouse?.name ?? ''}`} aria-haspopup="menu"><span className="max-w-[calc(100vw-16.5rem)] truncate tab:max-w-48">{warehouse ? short(warehouse) : t('Warehouse')}</span><ChevronDown aria-hidden="true" className="text-muted" /></button>} />}
    </>}
    summary={rates && pickups.length ? money : <Line label={t('Total weight')} value={weight} />} compact
    bar={pickups.length ? (rates ? { label: weight, value: rs(total), details: money, detailsTitle: t('Total cost') } : { label: t('Total weight'), value: weight }) : undefined}
    above={removed && !rows.some((row) => row.id === removed.row.id) && <div role="status" className="flex items-center justify-between gap-3 rounded-control bg-ink py-1 ps-4 pe-1.5 text-sm font-semibold text-surface">
      <span className="min-w-0 truncate"><bdi>{removed.name}</bdi> {t('removed')}</span>
      <button type="button" className="min-h-11 cursor-pointer px-3 font-bold underline" onClick={undo}>{t('Undo')}</button>
    </div>}>
    {!rates && <Notice icon={Lock} title={t('Price is set by the owner.')}>{t('You only type the weight.')}</Notice>}
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="h6">{t('Picked up from')}</h2>
        {picker(({ open }) => <button type="button" className="btn btn-outline btn-icon" aria-label={t('Add workshop or cash purchase')} title={t('Add workshop or cash purchase')} onClick={open}><Plus aria-hidden="true" /></button>)}
      </div>
      <UnitChips unit={unit} onChange={(next) => {
        setRows(rows.map((row) => inUnit(row, unit, next)));
        // The removed row too: it may come back.
        if (removed) setRemoved({ ...removed, row: inUnit(removed.row, unit, next) });
        setUnit(next);
      }} />
      {rows.length > 0 ? <Panel>
        <div className="*:last:border-b-0 *:last:pb-0">
          {rows.map((row) => <PurchaseRow key={row.id} row={row} workshop={row.cash ? undefined : byId.get(row.id)} unit={unit} added={added === row.id}
            onChange={(next) => setRows(rows.map((other) => (other.id === next.id ? next : other)))} onRemove={(name) => remove(row, name)} />)}
        </div>
      </Panel> : <Card padding="none">{picker(({ open }) => <button type="button" className="w-full cursor-pointer p-4 text-start" onClick={open}>
        <span className="block font-semibold text-ink">{t('No workshop yet')}</span><span className="sub">{t('Tap to choose where you picked up from')}</span>
      </button>)}</Card>}
    </section>
    {warehouses.length === 0 && <Group label={t('To warehouse')} error={errorOf('warehouse')}><Notice tone="bad">{t('Choose a warehouse')}</Notice></Group>}
    <LabourerChips labourers={labourers} last={last} chosen={labourerIds} onChange={setLabourers} />
    <MoreDetails value={details} onChange={setDetails} />
  </FormLayout>;
}
