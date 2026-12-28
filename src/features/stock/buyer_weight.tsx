import { boxText, munnAndKg } from '../../data/format';
import { KG_PER_MUNN, type TruckDrop } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Group, NumberField, weightKg } from '../shared/fields';

export interface WeightBox { munn: string; kg: string }
export const boxOf = (kg: number): WeightBox => { const whole = Math.floor(kg / KG_PER_MUNN + 1e-9); return { munn: boxText(whole), kg: boxText(kg - whole * KG_PER_MUNN) }; };
export const kgOf = (box: WeightBox) => weightKg({ unit: 'Mixed', munn: box.munn, kg: box.kg });

/** The munn and the kg of one buyer (`name` when there are more), and under them what he was sent and what that makes of it. */
export default function BuyerWeight({ label, drop, name, now, box, onBox }: { label: string; drop: TruckDrop; name?: string; now: string; box: WeightBox; onBox: (box: WeightBox) => void }) {
  const { t } = useLanguage();
  return <>
    {name && <h3 className="font-bold text-ink"><bdi>{name}</bdi></h3>}
    <Group label={label}>
      <div className="grid grid-cols-2 gap-2.5">
        <NumberField aria-label={`${label}, ${t('Munn')}`} placeholder={t('Munn')} value={box.munn} onText={(munn) => onBox({ munn, kg: box.kg })} />
        <NumberField aria-label={`${label}, ${t('Kg')}`} placeholder={t('Kg')} value={box.kg} onText={(kg) => onBox({ munn: box.munn, kg })} />
      </div>
      <p className="text-note text-muted">{t('You sent')} {munnAndKg(drop.kg, t)} · {now}</p>
    </Group>
  </>;
}
