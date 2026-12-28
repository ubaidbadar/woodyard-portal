import { useState } from 'react';
import { munnAndKg, rs, rupees, today } from '../../data/format';
import { sum, type Truck, type TruckDrop } from '../../data/model';
import { dropBill, dropPaid, truckMoney } from '../../data/truck_money';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import { MoneyField } from '../shared/fields';
import { Line, SaveButton, SaveError } from '../shared/parts';
import PickMenu from '../shared/pick_menu';
import { useWorkspace } from '../workspace/workspace';
import BuyerWeight, { boxOf, kgOf, type WeightBox } from './buyer_weight';
import { ProfitResult } from './sale_lines';

/** What he had of it: what the factory weighed, or what was sent. */
const hadOf = (d: TruckDrop) => d.receivedKg ?? d.kg;

/** "Truck returned": how much came back, all of it unless less is typed, and what the way back cost. It becomes your own stock. */
export default function TruckReturn({ truck, close }: { truck: Truck; close: () => void }) {
  const { t } = useLanguage();
  const { repo, byId, can, warehouses } = useWorkspace();
  const [boxes, setBoxes] = useState(() => truck.drops.map((d) => boxOf(hadOf(d))));
  const [rent, setRent] = useState('');
  // A truck filled at the workshops was in none of them: it goes into the first.
  const [into, setInto] = useState(() => (warehouses.find((w) => w.id === truck.warehouseId) ?? warehouses[0])?.id ?? '');
  const form = useSave();
  const save = () => form.save(() => repo.returnTruck(truck.id, boxes.map(kgOf), rupees(rent), into), () => { toast.success(t('Saved')); close(); });
  const next: Truck = { ...truck, drops: truck.drops.map((d, i) => ({ ...d, backKg: kgOf(boxes[i]!) })), returned: { day: today(), rent: rupees(rent), warehouseId: into } };
  const { sale, whole } = truckMoney(next);
  const given = sum(truck.drops, (d) => dropPaid(truck, d));
  return <div className="space-y-3.5" onInput={form.clear}>
    {truck.drops.map((d, i) => <CameBack key={i} drop={d} box={boxes[i]!} name={truck.drops.length > 1 ? byId.get(d.buyerId)?.name : undefined} onBox={(box) => setBoxes(boxes.map((old, at) => (at === i ? box : old)))} />)}
    <MoneyField label={t('Return rent')} value={rent} onText={setRent} />
    <div className="space-y-2">
      {warehouses.length > 1 ? <div className="flex items-center justify-between gap-3 text-sm"><span className="text-body">{t('Goes into')}</span><PickMenu label={t('Goes into')} options={warehouses.map((w) => [w.id, w.name || w.city] as const)} value={into} onChange={setInto} /></div>
        : <Line label={t('Goes into')} value={t('My stock')} />}
      {can('SeeRates') && <>
        <Line label={t('Bill when sent')} value={rs(sum(truck.drops, dropBill))} />
        <Line label={t('New bill')} value={rs(sale)} />
        {given > sale ? <Line label={t('His advance with you')} value={rs(given - sale)} tone="good" /> : sale > 0 && <Line label={t('Left to take')} value={rs(sale - given)} tone={sale > given ? 'bad' : undefined} />}
        {can('SeeProfit') && <ProfitResult value={whole} />}
      </>}
    </div>
    <SaveError form={form} />
    <SaveButton form={form} type="button" className="btn btn-primary btn-large" onClick={() => void save()}>{t('Save')}</SaveButton>
  </div>;
}

function CameBack({ drop, box, name, onBox }: { drop: TruckDrop; box: WeightBox; name?: string; onBox: (box: WeightBox) => void }) {
  const { t } = useLanguage();
  const keeps = hadOf(drop) - kgOf(box);
  return <div className="space-y-2">
    <BuyerWeight label={t('Weight that came back')} drop={drop} name={name} now={keeps < 0.005 ? t('all of it') : `${t('he keeps')} ${munnAndKg(keeps, t)}`} box={box} onBox={onBox} />
  </div>;
}
