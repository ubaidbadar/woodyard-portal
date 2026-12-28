import { ChevronDown } from 'lucide-react';
import type { Person, TruckDrop } from '../../data/model';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { Group, useUnits, type WeightUnit } from '../shared/fields';
import IconButton from '../shared/icon_button';
import { RowText } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import TabsCard from '../shared/tabs_card';
import { useWorkspace } from '../workspace/workspace';
import BuyerPays from './buyer_pays';
import DropRate from './drop_rate';
import DropRow from './drop_row';
import { newDrop, type DropRow as Row } from './truck_rows';
import type useWeightRows from './useWeightRows';
import { RateText } from './weight_row';
import { personOf } from './weights';

interface Props {
  list: ReturnType<typeof useWeightRows<Row>>;
  /** An older truck went to more buyers than one: each has his own weight and payment. */
  many: boolean;
  unit: WeightUnit;
  buyers: Person[];
  /** What each row comes to. */
  drops: TruckDrop[];
  /** What each buyer usually pays. */
  usual: number[];
  error?: string;
  payErrors?: string[];
  onPicked: () => void;
}

/** Who buys it, his rate, and what he gives now, in one card. The arrow changes who it is. */
export default function SoldTo({ list, many, unit, buyers, drops, usual, error, payErrors, onPicked }: Props) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const rates = can('SeeRates');
  // Only who sees the bills and may take money says what the buyer gives.
  const takes = rates && can('AddMoney');
  const nameOf = (row: Row) => byId.get(personOf(row))?.name ?? '';
  const pays = (row: Row, i: number) => <BuyerPays key={row.id} name={many ? nameOf(row) : undefined} drop={drops[i]!} value={row} onChange={({ pay, part }) => list.change({ ...row, pay, part })} error={payErrors?.[i] ? t(payErrors[i]) : undefined} />;
  const units = useUnits();
  if (many) return <Group over label={t('Sold to')} error={error}>
    <TabsCard label={t('Weight')} options={[units.find(([u]) => u === unit)!]} value={unit} onChange={list.changeUnit}>
      {list.rows.map((row, i) => <DropRow key={row.id} row={row} name={nameOf(row)} unit={unit} added={false} kg={drops[i]!.kg} rate={drops[i]!.rate} usual={usual[i]!} onChange={list.change} onRemove={list.remove} />)}
    </TabsCard>
    {takes && <Card padding="none" className="mt-3.5 px-4 py-1">{list.rows.map(pays)}</Card>}
  </Group>;

  const row = list.rows[0];
  const drop = drops[0];
  // The rate and the payment typed were for the one before.
  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose a buyer')} people={buyers} chosen={row ? [personOf(row)] : []} add="Buyer" component={component} detail={(p) => p.city}
    onChange={([id]) => { if (id && (!row || id !== personOf(row))) { list.put([newDrop(id)]); onPicked(); } }} />;
  return <Group over label={t('Sold to')} error={error}><Card padding="none" className="px-4">
    {!row || !drop ? picker(({ open }) => <button type="button" className="row my-1.5" onClick={open}><RowText title={t('No buyer yet')} detail={t('Tap to choose who buys it')} /></button>) : <>
      <div className="flex items-center gap-2 py-2.5">
        <div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink"><bdi>{nameOf(row)}</bdi></p>
          {rates && <DropRate name={nameOf(row)} kg={drop.kg} rate={drop.rate} usual={usual[0]!} onDone={(rate) => list.change({ ...row, rate })} component={({ open }) => <RateText id={row.id} rate={drop.rate} missing={drop.rate <= 0 && drop.kg > 0} onClick={open} />} />}</div>
        {picker(({ open }) => <IconButton icon={ChevronDown} look="ghost" className="-mx-2 shrink-0 text-ink" label={t('Change buyer')} onClick={open} />)}
      </div>
      {takes && <div className="-mx-4 border-t border-line px-4">{pays(row, 0)}</div>}
    </>}
  </Card></Group>;
}
