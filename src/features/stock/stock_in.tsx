import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banknote, Lock } from 'lucide-react';
import { plural, rs, rupees, today } from '../../data/format';
import { lastLabourers, mostUsedFirst, recentStockIns, startWorkshops } from '../../data/habits';
import { isDirect, pickupBill, sum, wageFor, type Cost, type Entry, type Pickup } from '../../data/model';
import { sharedWith, stockShares } from '../../data/truck_money';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import useSoon from '../../hooks/useSoon';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import Saved from '../records/saved';
import Costs, { realCosts } from '../shared/costs';
import { DateField, MoneyField, PhotosField, TextField } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Line, Notice } from '../shared/parts';
import PickPeople, { addText } from '../shared/pick_people';
import { HIDDEN, isCollector, isLabourer, isWorkshop, useEntries, usePeople, useWorkspace } from '../workspace/workspace';
import InsidePrice from './inside_price';
import LabourerChips from './labourer_chips';
import MoreDetails from './more_details';
import PurchaseRow from './purchase_row';
import { newRow, rowProblems, toPickup, whoseText, type Purchase } from './stock_rows';
import StockShares from './stock_shares';
import TotalLines from './total_lines';
import useWeightRows from './useWeightRows';
import WarehousePick from './warehouse_pick';
import { askRate, UndoBar } from './weight_row';
import { shownWeight } from './weights';
import useFields from '../../hooks/useFields';
import RowsCard from './rows_card';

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
  const [params] = useSearchParams();
  const { warehouses, byId, business, repo, can } = useWorkspace();
  const rates = can('SeeRates');
  const labourers = mostUsedFirst(usePeople(isLabourer), runs.flatMap((run) => run.labourerIds));
  const workshops = usePeople(isWorkshop);
  /** Someone collects with you, so each workshop says whose its profit is. */
  const partners = usePeople(isCollector).length > 0;

  const [warehouseId, setWarehouse] = useState(warehouses[0]?.id ?? '');
  const [day, setDay] = useState(today);
  const { rows, unit, added, removed, ...list } = useWeightRows(() => startWorkshops(runs, workshops, params.get('workshop') ?? undefined).map(newRow));
  const [last] = useState(() => lastLabourers(runs, labourers));
  const [labourerIds, setLabourers] = useState(last);
  const [details, set] = useFields({ rent: '', note: '', inside: '', costs: [] as Cost[], photos: [] as string[] });
  const [saved, setSaved] = useState<string>();
  const nameOf = (row: Purchase) => (row.cash ? t('Bought with cash') : byId.get(row.id)?.name ?? '');

  // Workshops are looked up as they are now: a payment saved on another phone changes the advance shown here.
  const all = rows.map((row): Pickup => ({ ...toPickup(row, unit, byId.get(row.id)), ...sharedWith(row.id, byId) }));
  // A row without a weight is not saved.
  const filled = rows.filter((_, i) => all[i]!.kg > 0);
  const pickups = all.filter((p) => p.kg > 0);
  const kg = sum(pickups, (p) => p.kg);
  const bills = sum(pickups, pickupBill);
  const wages = labourerIds.map((id) => wageFor(byId.get(id), kg / labourerIds.length, business.kgPerMunn));
  const earned = sum(wages, (w) => w);
  const rent = rupees(details.rent);
  const costs = [...(rent > 0 ? [{ label: 'Loader rickshaw rent', amount: rent }] : []), ...realCosts(details.costs)];
  const spent = sum(costs, (c) => c.amount);
  const total = bills + earned + spent;
  const insideRate = rupees(details.inside) || business.insideRate;
  const shares = stockShares(pickups, earned + spent, insideRate);
  const sharedKg = sum(shares, (s) => s.kg);
  const warehouse = warehouses.find((w) => w.id === warehouseId);
  const weight = shownWeight(kg, unit, t);

  const form = useSave({ warehouse: !warehouseId && 'Choose a warehouse' });
  const { errorOf, save, clear } = form;
  const unclear = filled.find((row) => Object.values(rowProblems(row, toPickup(row, unit, byId.get(row.id)), rates)).some(Boolean));
  const noInside = rates && sharedKg > 0 && insideRate <= 0;
  const submit = () => {
    if (!pickups.length) return;
    // A missing rate or payment opens its own sheet, which says what is wrong.
    if (unclear) return askRate(unclear.id);
    if (noInside) return askRate('inside');
    void save(async () => setSaved(await repo.saveStockIn({ warehouseId, day, labourerIds, pickups, costs, slipPhotos: details.photos, note: details.note.trim(), insideRate })));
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

  return <FormLayout title={t('Stock in')} form={form} boxes={['day']} onSubmit={submit} off={!pickups.length}
    action={!pickups.length ? t('Type a weight to save') : (unclear ? rates && toPickup(unclear, unit, byId.get(unclear.id)).rate <= 0 : noInside) ? t('Add rate') : t('Save')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={day} onText={setDay} error={errorOf('day')} />
      <WarehousePick label={t('To warehouse')} value={warehouseId} onChange={setWarehouse} />
    </>}
    bar={pickups.length ? { label: weight, value: rates ? rs(total) : HIDDEN } : undefined}
    detailsTitle={t('Total cost')} details={rates && <><TotalLines pickups={pickups} people={byId} wages={wages} costs={costs} total={total} />{can('SeeProfit') && insideRate > 0 && <StockShares shares={shares} />}</>}
    above={removed && <UndoBar name={nameOf(removed)} onUndo={list.undo} />}>
    {!rates && <Notice icon={Lock} title={t('Price is set by the owner.')}>{t('You only type the weight.')}</Notice>}
    <RowsCard title={t('Picked up from')} add={t('Add workshop or cash purchase')} picker={picker} unit={unit} onUnit={list.changeUnit} empty={!rows.length && [t('No workshop yet'), t('Tap to choose where you picked up from')]}>
      {rows.map((row, i) => <PurchaseRow key={row.id} row={row} name={nameOf(row)} workshop={row.cash ? undefined : byId.get(row.id)} unit={unit} added={added === row.id} whose={partners ? whoseText(all[i]!, t) : undefined} onChange={list.change} onRemove={list.remove} />)}
    </RowsCard>
    {rates && all.some((p) => p.partnerId) && <Card padding="none" className="px-4 py-3"><InsidePrice kg={sharedKg} rate={insideRate} onDone={(inside) => set({ inside })} /></Card>}
    <LabourerChips labourers={labourers} last={last} chosen={labourerIds} onChange={setLabourers} />
    <MoreDetails empty={t('Rent, costs, note, slip photos')} filled={[spent > 0 && (rates ? rs(spent) : HIDDEN), details.note.trim() !== '' && t('Note'), details.photos.length > 0 && `${details.photos.length} ${t('photos')}`]}>
      <MoneyField label={t('Loader rickshaw rent')} value={details.rent} onText={(text) => set({ rent: text })} />
      <TextField label={t('Note (optional)')} placeholder={t('Anything to remember')} value={details.note} onText={(note) => set({ note })} />
      <Costs costs={details.costs} onChange={(next) => set({ costs: next })} />
      <PhotosField label={t('Slip photos')} ids={details.photos} onChange={(photos) => set({ photos })} />
    </MoreDetails>
  </FormLayout>;
}
