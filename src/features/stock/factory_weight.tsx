import { useState } from 'react';
import { boxText, munnAndKg, rs, weightChange } from '../../data/format';
import { KG_PER_MUNN, pickupBill, type Truck, type TruckDrop } from '../../data/model';
import type { DropWeight } from '../../data/postings';
import { fullBill } from '../../data/truck_money';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl, toast } from '../../ui';
import { Group, NumberField, weightKg } from '../shared/fields';
import { Result } from '../shared/form_layout';
import { Line, SaveButton, SaveError } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

interface Box { munn: string; kg: string; byFactory: boolean }
const boxOf = (d: TruckDrop): Box => {
  const whole = d.receivedKg === null ? 0 : Math.floor(d.receivedKg / KG_PER_MUNN + 1e-9);
  return { munn: boxText(whole), kg: d.receivedKg === null ? '' : boxText(d.receivedKg - whole * KG_PER_MUNN), byFactory: d.receivedKg === null || d.byFactory === true };
};
/** Left empty, the factory weighed the same. */
const weightOf = (box: Box, d: TruckDrop): DropWeight => ({ kg: weightKg({ unit: 'Mixed', munn: box.munn, kg: box.kg }) || d.kg, byFactory: box.byFactory });

/** "Reached factory": their weight for each buyer, and whether he pays for it or for what was sent. The bill changes while it is typed. */
export default function FactoryWeight({ truck, close }: { truck: Truck; close: () => void }) {
  const { t } = useLanguage();
  const { repo, byId } = useWorkspace();
  const [boxes, setBoxes] = useState(() => truck.drops.map(boxOf));
  const form = useSave();
  const save = () => form.save(() => repo.saveFactoryWeight(truck.id, truck.drops.map((d, i) => weightOf(boxes[i]!, d))), () => { toast.success(t('Saved')); close(); });
  return <div className="space-y-5">
    {truck.drops.map((d, i) => <DropBoxes key={i} drop={d} box={boxes[i]!} name={truck.drops.length > 1 ? byId.get(d.buyerId)?.name : undefined} onBox={(box) => setBoxes(boxes.map((old, at) => (at === i ? box : old)))} />)}
    <SaveError form={form} />
    <SaveButton form={form} type="button" className="btn btn-primary btn-large" onClick={() => void save()}>{t('Save')}</SaveButton>
  </div>;
}

function DropBoxes({ drop: d, box, name, onBox }: { drop: TruckDrop; box: Box; name?: string; onBox: (box: Box) => void }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const { kg, byFactory } = weightOf(box, d);
  const [before, now] = [pickupBill(d), fullBill({ ...d, receivedKg: kg, byFactory })];
  const label = t('Weight at factory');
  return <div className="space-y-3.5">
    {name && <h3 className="font-bold text-ink"><bdi>{name}</bdi></h3>}
    <Group label={label}>
      <div className="grid grid-cols-2 gap-3">
        <NumberField aria-label={`${label}, ${t('Munn')}`} placeholder={t('Munn')} value={box.munn} onText={(munn) => onBox({ ...box, munn })} />
        <NumberField aria-label={`${label}, ${t('Kg')}`} placeholder={t('Kg')} value={box.kg} onText={(kg) => onBox({ ...box, kg })} />
      </div>
      <p className="text-[0.8125rem] text-muted">{t('You sent')} {munnAndKg(d.kg, t)} · {weightChange(kg - d.kg, t)}</p>
    </Group>
    {can('SeeRates') && <>
      <Group label={t('Buyer pays for')}><SegmentedControl aria-label={t('Buyer pays for')} options={[['factory', t('Factory weight')], ['sent', t('Sent weight')]] as const} value={byFactory ? 'factory' : 'sent'} onChange={(by) => onBox({ ...box, byFactory: by === 'factory' })} /></Group>
      <div className="space-y-2">
        <Line label={t('Bill when sent')} value={rs(before)} />
        {now !== before && <Line label={t('Difference')} value={`${now < before ? '−' : '+'} ${rs(now - before)}`} tone={now < before ? 'bad' : 'good'} />}
        <Result label={t('New bill')} value={rs(now)} />
      </div>
    </>}
  </div>;
}
