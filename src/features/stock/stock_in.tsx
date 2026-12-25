import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banknote, Lock, Plus } from 'lucide-react';
import { plural, rs, rupees, today } from '../../data/format';
import { lastLabourers, mostUsedFirst, recentStockIns, startWorkshops } from '../../data/habits';
import { isDirect, pickupBill, sum, wageFor, type Cost, type Entry } from '../../data/model';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import useSoon from '../../hooks/useSoon';
import { useLanguage } from '../../i18n/language';
import Saved from '../records/saved';
import Costs, { realCosts } from '../shared/costs';
import { DateField, Group, NumberField, PhotosField, TextField, useUnits } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Line, Notice, RowText } from '../shared/parts';
import PickPeople, { addText } from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import { HIDDEN, useEntries, useWorkspace } from '../workspace/workspace';
import LabourerChips from './labourer_chips';
import MoreDetails from './more_details';
import PurchaseRow from './purchase_row';
import { newRow, rowProblems, toPickup, type Purchase } from './stock_rows';
import TotalLines from './total_lines';
import useWeightRows from './useWeightRows';
import WarehousePick from './warehouse_pick';
import { askRate, UndoBar } from './weight_row';
import { shownWeight } from './weights';

/**
 * Sawdust bought for one warehouse, with the labourers who collected it. The usual things are already chosen from the
 * last stock ins, so most days only the weights are typed: one page, one save.
 */
export default function StockIn() {
  const { t } = useLanguage();
  // "Add another" starts a fresh form.
  const [round, setRound] = useState(0);
  const entries = useSoon(useEntries({ order: 'createdAt', descending: true, count: 300 }));
  if (!entries) return <Page title={t('Stock in')}><Loading /></Page>;
  return <StockInForm key={round} runs={recentStockIns(entries, today())} onAgain={() => setRound(round + 1)} />;
}

/** The cash purchase among the ticked workshops. */
const CASH = 'cash';

function StockInForm({ runs, onAgain }: { runs: Entry[]; onAgain: () => void }) {
  const { t, urdu } = useLanguage();
  const units = useUnits();
  const [params] = useSearchParams();
  const { warehouses, people, byId, business, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const labourers = mostUsedFirst(people.filter((p) => p.type === 'Labourer' || p.extraTypes.includes('Labourer')), runs.flatMap((run) => run.labourerIds));
  const workshops = people.filter((p) => p.type === 'Workshop');

  const [warehouseId, setWarehouse] = useState(warehouses[0]?.id ?? '');
  const [day, setDay] = useState(today);
  const { rows, unit, added, removed, ...list } = useWeightRows(() => startWorkshops(runs, workshops, params.get('workshop') ?? undefined).map(newRow));
  const [last] = useState(() => lastLabourers(runs, labourers));
  const [labourerIds, setLabourers] = useState(last);
  const [details, setDetails] = useState({ rent: '', note: '', costs: [] as Cost[], photos: [] as string[] });
  const set = (part: Partial<typeof details>) => setDetails({ ...details, ...part });
  const [saved, setSaved] = useState<string>();
  const nameOf = (row: Purchase) => (row.cash ? t('Bought with cash') : byId.get(row.id)?.name ?? '');

  // Workshops are looked up as they are now: a payment saved on another phone changes the advance shown here.
  const all = rows.map((row) => toPickup(row, unit, byId.get(row.id)));
  // A row without a weight is not saved.
  const filled = rows.filter((_, i) => all[i]!.kg > 0);
  const pickups = all.filter((p) => p.kg > 0);
  const kg = sum(pickups, (p) => p.kg);
  const bills = sum(pickups, pickupBill);
  const wages = labourerIds.map((id) => wageFor(byId.get(id), kg / labourerIds.length, business.kgPerMunn));
  const rent = rupees(details.rent);
  const costs = [...(rent > 0 ? [{ label: 'Loader rickshaw rent', amount: rent }] : []), ...realCosts(details.costs)];
  const spent = sum(costs, (c) => c.amount);
  const total = bills + sum(wages, (w) => w) + spent;
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const weight = shownWeight(kg, unit, t);

  const form = useSave({ warehouse: !warehouseId && 'Choose a warehouse' });
  const { errorOf, save, clear } = form;
  const unclear = filled.find((row) => Object.values(rowProblems(row, toPickup(row, unit, byId.get(row.id)), rates)).some(Boolean));
  const submit = () => {
    if (!pickups.length) return;
    // A missing rate or payment opens its own sheet, which says what is wrong.
    if (unclear) return askRate(unclear.id);
    void save(async () => setSaved(await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos: details.photos, note: details.note.trim() })));
  };

  if (saved) {
    const shops = pickups.filter((p) => !isDirect(p)).length;
    const direct = pickups.length - shops;
    const what = [shops > 0 && `${shops} ${t(plural(shops, 'workshop'))}`, direct > 0 && `${direct} ${t(plural(direct, 'cash purchase'))}`].filter(Boolean).join(' · ');
    return <Saved title={t('Stock in')} text={`${t('Added to')} ${warehouse?.name ?? ''}. ${t('The balances are updated.')}`} entryId={saved} again={t('Add another stock in')} onAgain={onAgain}>
      <Line label={t('What')} value={what} /><Line label={t('Weight')} value={weight} /><Line label={t('Warehouse')} value={warehouse?.name ?? ''} />
      <Result label={t('Total cost')} value={rates ? rs(total) : HIDDEN} />
    </Saved>;
  }

  const free = workshops.filter((w) => !rows.some((row) => row.id === w.id));
  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose workshops')} people={free} chosen={[]} add="Workshop" component={component}
    adding={{ text: (ids) => addText(t, urdu, ids.filter((id) => id !== CASH).length, 'workshop', ids.includes(CASH)) }}
    onChange={(ids) => { list.add(ids.map((id) => (id === CASH ? newRow() : newRow(id)))); clear(); }} detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')}
    // A cash purchase has no usual rate, so only someone who may see rates can record one.
    extra={rates ? { id: CASH, title: t('Bought with cash'), detail: t('Not from a workshop'), icon: Banknote } : undefined} />;
  const plus = t('Add workshop or cash purchase');

  return <FormLayout title={t('Stock in')} form={form} boxes={['day']} onSubmit={submit} off={!pickups.length}
    action={!pickups.length ? t('Type a weight to save') : unclear && rates && toPickup(unclear, unit, byId.get(unclear.id)).rate <= 0 ? t('Add rate') : t('Save')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
      <WarehousePick label={t('To warehouse')} value={warehouseId} onChange={setWarehouse} />
    </>}
    bar={pickups.length ? { label: weight, value: rates ? rs(total) : HIDDEN } : undefined}
    detailsTitle={t('Total cost')} details={rates && <TotalLines pickups={pickups} people={byId} wages={wages} costs={costs} total={total} />}
    above={removed && <UndoBar name={nameOf(removed)} onUndo={list.undo} />}>
    {!rates && <Notice icon={Lock} title={t('Price is set by the owner.')}>{t('You only type the weight.')}</Notice>}
    <Group label={t('Picked up from')} action={picker(({ open }) => <button type="button" className="btn btn-ghost btn-icon -me-3 text-ink" aria-label={plus} title={plus} onClick={open}><Plus aria-hidden="true" /></button>)}>
      <TabsCard label={t('Weight')} options={units} value={unit} onChange={list.changeUnit}>
        {rows.map((row) => <PurchaseRow key={row.id} row={row} name={nameOf(row)} workshop={row.cash ? undefined : byId.get(row.id)} unit={unit} added={added === row.id} onChange={list.change} onRemove={() => list.remove(row)} />)}
        {!rows.length && picker(({ open }) => <button type="button" className="row" onClick={open}><RowText title={t('No workshop yet')} detail={t('Tap to choose where you picked up from')} /></button>)}
      </TabsCard>
    </Group>
    <LabourerChips labourers={labourers} last={last} chosen={labourerIds} onChange={setLabourers} />
    <MoreDetails empty={t('Rent, costs, note, slip photos')} filled={[spent > 0 && (rates ? rs(spent) : HIDDEN), details.note.trim() !== '' && t('Note'), details.photos.length > 0 && `${details.photos.length} ${t('photos')}`]}>
      <NumberField label={t('Loader rickshaw rent')} placeholder="Rs 0" value={details.rent} onText={(text) => set({ rent: text })} />
      <TextField label={t('Note (optional)')} placeholder={t('Anything to remember')} value={details.note} onText={(note) => set({ note })} />
      <Costs costs={details.costs} onChange={(next) => set({ costs: next })} />
      <PhotosField label={t('Slip photos')} ids={details.photos} onChange={(photos) => set({ photos })} />
    </MoreDetails>
  </FormLayout>;
}
