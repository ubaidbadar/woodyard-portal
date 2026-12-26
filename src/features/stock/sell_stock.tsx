import { useState, type ReactNode } from 'react';
import { munn, rs, rsMinus, rupees, today } from '../../data/format';
import { ownBusinessPerson, take } from '../../data/lots';
import { ratePerMunn, type Truck } from '../../data/model';
import { sale, type SaleDraft } from '../../data/postings';
import { toLot, toWarehouse } from '../../data/read';
import { truckMoney } from '../../data/truck_money';
import useCollection from '../../hooks/useCollection';
import useFields from '../../hooks/useFields';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { DateField, FormCard, SwitchRow, useUnits, weightKg, type WeightUnit } from '../shared/fields';
import Saved from '../records/saved';
import FormLayout from '../shared/form_layout';
import { Line } from '../shared/parts';
import PickMenu from '../shared/pick_menu';
import TabsCard from '../shared/tabs_card';
import { useOthersOwned, useRecords, useWorkspace } from '../workspace/workspace';
import DropRate from './drop_rate';
import StockSides from './stock_sides';
import WarehousePick from './warehouse_pick';
import { askRate, RateText, WeightBoxes } from './weight_row';
import { inUnit, shownWeight, type WeightCells } from './weights';

/**
 * Sells stock to another business of the same owner. One weight and one rate: whose sawdust it was, the app knows. It is saved here as
 * sold and there as a stock in.
 */
export default function SellStock() {
  // "Sell more" starts a fresh form.
  const [round, setRound] = useState(0);
  return <SaleForm key={round} onAgain={() => setRound(round + 1)} />;
}

function SaleForm({ onAgain }: { onAgain: () => void }) {
  const { t } = useLanguage();
  const { warehouses, byId, repo } = useWorkspace();
  const others = useOthersOwned();
  const lots = useRecords('lots', toLot, { where: [['kg', '>', 0]] }).data ?? [];
  const [unit, setUnit] = useState<WeightUnit>('Kg');
  const [cells, setCells] = useState<WeightCells>({ id: 'sold', munn: '', kg: '' });
  const [box, set] = useFields({ from: warehouses[0]?.id ?? '', day: today(), to: others[0]?.id ?? '', into: '', rate: '', paidNow: true });
  const [sold, setSold] = useState<{ truck: Truck; entryId: string }>();
  const to = others.find((b) => b.id === box.to);
  const there = useCollection(to ? `businesses/${to.id}/warehouses` : null, toWarehouse).data;
  const into = there?.find((w) => w.id === box.into) ?? there?.[0];
  const from = warehouses.find((w) => w.id === box.from);
  const usual = ratePerMunn(byId.get(ownBusinessPerson(box.to))) ?? 0;
  const rate = rupees(box.rate) || usual;
  const kg = weightKg({ ...cells, unit });
  const draft: SaleDraft = { warehouseId: box.from, day: box.day, kg, rate, paidNow: box.paidNow, toBusinessId: box.to, toBusinessName: to?.name ?? '', toWarehouseId: into?.id ?? '' };
  const now = from && kg > 0 && rate > 0 ? sale('', draft, from, take(lots, from, kg), '') : undefined;
  const tooMuch = kg > (from?.stockKg ?? 0) + 0.001;
  const form = useSave({ into: there && !into && 'Add a warehouse in that business first.' });
  const submit = () => {
    if (kg <= 0 || tooMuch) return;
    if (rate <= 0) return askRate('sold');
    void form.save(async () => setSold(await repo.sellStock(draft)));
  };
  const units = useUnits();

  if (sold) return <Saved title={t('Sell stock')} entryId={sold.entryId} text={t('It is sold here, and it is in stock there.')} again={t('Sell more')} onAgain={onAgain}>
    <Line label={t('Sold to')} value={sold.truck.number} /><Line label={t('Weight')} value={shownWeight(sold.truck.kg, unit, t)} /><Line label={t('Total')} value={rs(truckMoney(sold.truck).sale)} />
    <Line strong label={t('You keep')} value={rsMinus(truckMoney(sold.truck).profit)} />
  </Saved>;

  const line = (label: string, end: ReactNode) => <div className="flex min-h-8 items-center justify-between gap-3 border-b border-line pb-3 text-sm"><span className="text-body">{t(label)}</span>{end}</div>;
  return <FormLayout title={t('Sell stock')} form={form} boxes={['day']} onSubmit={submit} off={kg <= 0 || tooMuch || !to}
    action={t(kg <= 0 ? 'Type a weight to save' : tooMuch ? 'More than in stock' : rate <= 0 ? 'Add rate' : 'Save')}
    actions={<>
      <DateField variant="text" label={t('Date')} value={box.day} onText={(day) => set({ day })} error={form.errorOf('day')} />
      <WarehousePick label={t('From')} value={box.from} onChange={(id) => set({ from: id })} />
    </>}
    bar={kg > 0 ? { label: shownWeight(kg, unit, t), value: rs(now ? truckMoney(now).sale : 0) } : undefined}
    detailsTitle={t('Who gets what')} details={now && <StockSides truck={now} paid={`${now.number} ${t('pays')}`} />}>
    <TabsCard label={t('Weight')} options={units} value={unit} onChange={(next) => { setCells(inUnit(cells, unit, next)); setUnit(next); }}>
      <div className="flex items-center gap-2 py-2.5">
        <div className="min-w-0 flex-1"><p className="font-semibold text-ink">{t('Weight')}</p>{from && <p className="text-[0.8125rem] text-muted">{munn(from.stockKg)} {t('munn')} {t('in stock')}</p>}</div>
        <WeightBoxes name={t('Weight')} cells={cells} unit={unit} added onChange={(typed) => setCells({ ...cells, ...typed })} />
      </div>
    </TabsCard>
    <FormCard>
      {line('Sell to', others.length > 1 ? <PickMenu label={t('Sell to')} options={others.map((b) => [b.id, b.name] as const)} value={box.to} onChange={(id) => set({ to: id, into: '' })} /> : <b className="text-ink">{to?.name}</b>)}
      {there && there.length > 1 && line('Its warehouse', <PickMenu label={t('Its warehouse')} options={there.map((w) => [w.id, w.name] as const)} value={into?.id ?? ''} onChange={(id) => set({ into: id })} />)}
      {line('Price', <DropRate name={to?.name ?? ''} kg={kg} rate={rate} usual={usual} onDone={(text) => set({ rate: text })} component={({ open }) => <RateText id="sold" rate={rate} missing={rate <= 0 && kg > 0} onClick={open} />} />)}
      <SwitchRow label={t('Paid now')} checked={box.paidNow} onChange={(event) => set({ paidNow: event.target.checked })} />
    </FormCard>
  </FormLayout>;
}
