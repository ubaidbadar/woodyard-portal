import { Banknote, Warehouse as WarehouseIcon } from 'lucide-react';
import { munnAndKg } from '../../data/format';
import type { Pickup, Warehouse } from '../../data/model';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu } from '../../ui';
import type { WeightUnit } from '../shared/fields';
import { choices } from '../shared/pick_menu';
import PickPeople, { addText } from '../shared/pick_people';
import { isWorkshop, usePeople, useWorkspace } from '../workspace/workspace';
import PurchaseRow from './purchase_row';
import RowsCard from './rows_card';
import { newRow, STOCK, type Purchase } from './stock_rows';
import type useWeightRows from './useWeightRows';
import WeightRow from './weight_row';
import { personOf } from './weights';

const CASH = 'cash';

interface Props {
  list: ReturnType<typeof useWeightRows<Purchase>>;
  onUnit: (unit: WeightUnit) => void;
  /** What each row but your own stock comes to. */
  pickups: Record<string, Pickup>;
  /** Someone collects with you, so each purchase says whose its profit is. */
  shares: boolean;
  places: Warehouse[]; warehouseId: string; onWarehouse: (id: string) => void;
  nameOf: (id: string, cash?: boolean) => string;
  onAdded: () => void;
}

/** What the truck was filled with, in one list: your own stock, while there is some, and what was bought at the workshops for it. */
export default function PickedUpFrom({ list, onUnit, pickups, shares, places, warehouseId, onWarehouse, nameOf, onAdded }: Props) {
  const { t, urdu } = useLanguage();
  const { byId, can } = useWorkspace();
  const rates = can('SeeRates');
  const { rows, unit, added } = list;
  const workshops = usePeople(isWorkshop).filter((w) => !rows.some((row) => row.id === w.id));
  const from = places.find((w) => w.id === warehouseId);
  const available = from && `${munnAndKg(from.stockKg, t)} ${t('available')}`;
  const others = places.filter((w) => w.stockKg > 0 || w.id === warehouseId);
  const has = rows.some((row) => row.id === STOCK);
  const words = (ids: string[]) => (ids.includes(STOCK) ? `${t('Add')} ${ids.length}` : addText(t, urdu, ids.filter((id) => id !== CASH).length, 'workshop', ids.includes(CASH)));
  const picker = (component: OverlayTrigger) => <PickPeople title={t('Choose workshops')} people={workshops} chosen={[]} add="Workshop" component={component} adding={{ text: words }}
    onChange={(ids) => { list.add(ids.map((id) => newRow(id === CASH ? undefined : id))); onAdded(); }} detail={(p) => [p.city, rates && p.rate].filter(Boolean).join(' · ')}
    // Only what there is: without stock of your own it is not offered.
    before={!has && from && from.stockKg > 0 ? { id: STOCK, title: t('My stock'), detail: available!, icon: WarehouseIcon } : undefined}
    extra={rates ? { id: CASH, title: t('Bought with cash'), detail: t('Not from a workshop'), icon: Banknote } : undefined} />;
  const green = 'min-h-8 text-start text-[0.8125rem] font-semibold text-accent';
  return <RowsCard title={t('Picked up from')} add={t('Add workshop or cash purchase')} picker={picker} unit={unit} onUnit={onUnit} empty={!rows.length && [t('No workshop yet'), t('Tap to choose where you picked up from')]}>
    {rows.map((row) => (row.id === STOCK
      ? <WeightRow key={STOCK} row={row} name={t('My stock')} unit={unit} added={added === STOCK} onChange={list.change} onRemove={list.remove}>
        {others.length > 1 && from ? <DropdownMenu label={t('Choose a warehouse')} align="start" items={choices(others.map((w) => [w.id, `${w.city || w.name} · ${munnAndKg(w.stockKg, t)}`] as const), warehouseId, onWarehouse)}
          trigger={(props) => <button type="button" className={`cursor-pointer ${green}`} {...props}><bdi>{from.city || from.name} · {munnAndKg(from.stockKg, t)}</bdi></button>} />
          : available && <p className={`flex items-center ${green}`}><bdi>{available}</bdi></p>}
      </WeightRow>
      : <PurchaseRow key={row.id} row={row} name={nameOf(row.id, row.cash)} workshop={row.cash ? undefined : byId.get(personOf(row))} unit={unit} added={added === row.id} percent={shares ? pickups[row.id]?.partnerShare ?? 0 : undefined} onChange={list.change} onRemove={list.remove} />))}
  </RowsCard>;
}
