import { useState } from 'react';
import { munnAndKg, rs, rupees, today } from '../../data/format';
import { sum, type Truck, type TruckDrop, type Warehouse } from '../../data/model';
import { dropBill, dropPaid, truckMoney } from '../../data/truck_money';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import { MoneyField } from '../shared/fields';
import { Line, SaveEnd } from '../shared/parts';
import PickMenu from '../shared/pick_menu';
import { useWorkspace } from '../workspace/workspace';
import BuyerWeight, { boxOf, kgOf, type WeightBox } from './buyer_weight';
import { ProfitResult } from './sale_lines';

/** What he had of it: what the factory weighed, or what was sent. */
export const hadOf = (d: TruckDrop) => d.receivedKg ?? d.kg;
/** The warehouse a load of `truck` goes back into. A truck filled at the workshops was in none of them: it goes into the first. */
export const homeOf = (truck: Truck, warehouses: Warehouse[]) => (warehouses.find((w) => w.id === truck.warehouseId) ?? warehouses[0])?.id ?? '';

export function GoesInto({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { t } = useLanguage();
  const { warehouses } = useWorkspace();
  if (warehouses.length < 2) return <Line label={t('Goes into')} value={t('My stock')} />;
  return <div className="flex items-center justify-between gap-3 text-sm"><span className="text-body">{t('Goes into')}</span><PickMenu label={t('Goes into')} options={warehouses.map((w) => [w.id, w.name || w.city] as const)} value={value} onChange={onChange} /></div>;
}

/** "Truck returned": how much came back, all of it unless less is typed, and what the way back cost. It becomes your own stock. */
export default function TruckReturn({ truck, close }: { truck: Truck; close: () => void }) {
  const { t } = useLanguage();
  const { repo, byId, can, warehouses } = useWorkspace();
  const [boxes, setBoxes] = useState(() => truck.drops.map((d) => boxOf(hadOf(d))));
  const [rent, setRent] = useState('');
  const [into, setInto] = useState(() => homeOf(truck, warehouses));
  const form = useSave();
  const save = () => form.save(() => repo.returnTruck(truck.id, boxes.map(kgOf), rupees(rent), into), () => { toast.success(t('Saved')); close(); });
  const next: Truck = { ...truck, drops: truck.drops.map((d, i) => ({ ...d, backKg: kgOf(boxes[i]!) })), returned: { day: today(), rent: rupees(rent), warehouseId: into, byBuyer: false } };
  const { sale, whole } = truckMoney(next);
  const given = sum(truck.drops, (d) => dropPaid(truck, d));
  return <div className="space-y-3.5" onInput={form.clear}>
    {truck.drops.map((d, i) => <CameBack key={i} drop={d} box={boxes[i]!} name={truck.drops.length > 1 ? byId.get(d.buyerId)?.name : undefined} onBox={(box) => setBoxes(boxes.map((old, at) => (at === i ? box : old)))} />)}
    <MoneyField label={t('Return rent')} value={rent} onText={setRent} />
    <div className="space-y-2">
      <GoesInto value={into} onChange={setInto} />
      {can('SeeRates') && <>
        <Line label={t('Bill when sent')} value={rs(sum(truck.drops, dropBill))} />
        <Line label={t('New bill')} value={rs(sale)} />
        {given > sale ? <Line label={t('His advance with you')} value={rs(given - sale)} tone="good" /> : sale > 0 && <Line label={t('Left to take')} value={rs(sale - given)} tone={sale > given ? 'bad' : undefined} />}
        {can('SeeProfit') && <ProfitResult value={whole} />}
      </>}
    </div>
    <SaveEnd form={form} onClick={() => void save()}>{t('Save')}</SaveEnd>
  </div>;
}

function CameBack({ drop, box, name, onBox }: { drop: TruckDrop; box: WeightBox; name?: string; onBox: (box: WeightBox) => void }) {
  const { t } = useLanguage();
  const keeps = hadOf(drop) - kgOf(box);
  return <BuyerWeight label={t('Weight that came back')} drop={drop} name={name} now={keeps < 0.005 ? t('all of it') : `${t('he keeps')} ${munnAndKg(keeps, t)}`} box={box} onBox={onBox} />;
}
