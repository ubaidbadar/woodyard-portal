import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { munn, rs } from '../../data/format';
import { rentLabel, sum, type RentBy, type Truck } from '../../data/model';
import type { TruckDraft } from '../../data/postings';
import { dropPaid, truckMoney } from '../../data/truck_money';
import useBack from '../../hooks/useBack';
import type { Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl, Select, toast } from '../../ui';
import Saved from '../records/saved';
import Costs from '../shared/costs';
import { Group, TextField } from '../shared/fields';
import { Line } from '../shared/parts';
import { isTruckOwner, usePeople, useWorkspace } from '../workspace/workspace';
import type { TruckBox } from './truck_rows';

/** What both ways of filling a truck get: the last trucks, the one being changed, the boxes, and the choice of where it is filled. */
export interface TruckFormProps { trucks: Truck[]; old?: Truck; box: TruckBox; set: (part: Partial<TruckBox>) => void; from: ReactNode }
interface BoxProps { box: TruckBox; set: (part: Partial<TruckBox>) => void }

/** How many trucks used lately wait under the number box. */
const LAST_TRUCKS = 6;

/** The number, with the last trucks under it; one tap fills its driver and owner too. */
export function TruckNumber({ trucks, old, box, set }: BoxProps & { trucks: Truck[]; old?: Truck }) {
  const { t } = useLanguage();
  const last = trucks.filter((x, i) => x.number && trucks.findIndex((other) => other.number === x.number) === i).slice(0, LAST_TRUCKS);
  return <div className="space-y-2.5">
    <TextField className="uppercase" label={t('Truck number')} placeholder="LES-4521" autoComplete="off" value={box.number} onText={(number) => set({ number })} />
    {!old && last.length > 0 && <div role="group" aria-label={t('Last trucks')} className="hide-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-0.5">
      {last.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={box.number.trim().toUpperCase() === x.number.toUpperCase()} onClick={() => set({ number: x.number, driver: x.driver, ownerId: x.ownerId ?? '' })}><bdi>{x.number}</bdi></button>)}
    </div>}
  </div>;
}

export function DriverAndOwner({ box, set }: BoxProps) {
  const { t } = useLanguage();
  const owners = usePeople(isTruckOwner);
  return <>
    <TextField label={t('Driver')} value={box.driver} onText={(driver) => set({ driver })} />
    <Select label={t('Truck owner')} value={box.ownerId} options={[{ value: '', label: t('None') }, ...owners.map((p) => ({ value: p.id, label: p.name }))]} onChange={(event) => set({ ownerId: event.target.value })} />
  </>;
}

/** Who pays the rent, once there is any, and the other costs. */
export function RentAndCosts({ box, set, rent }: BoxProps & { rent: number }) {
  const { t } = useLanguage();
  return <>
    {rent > 0 && <Group label={t('Who pays the rent')}><SegmentedControl<RentBy> aria-label={t('Who pays the rent')} options={(['Me', 'Buyer', 'Shared'] as const).map((by) => [by, t(rentLabel[by])] as const)} value={box.rentBy} onChange={(rentBy) => set({ rentBy })} /></Group>}
    <Costs costs={box.costs} onChange={(next) => set({ costs: next })} />
  </>;
}

/** Saves the truck. A new one ends on "Saved", which is `sent`; a changed one goes back to its own page, which already shows the new figures. */
export function useSendTruck(form: Save, box: TruckBox, old?: Truck) {
  const { t } = useLanguage();
  const { repo } = useWorkspace();
  const goBack = useBack(old ? `/trucks/${old.id}` : '/');
  const [sent, setSent] = useState<{ truck: Truck; entryId: string }>();
  const send = (draft: Omit<TruckDraft, 'id' | 'number' | 'driver' | 'ownerId' | 'slipPhotos' | 'day'>) => void form.save(async () => {
    const done = await repo.sendTruck({ ...draft, id: old?.id, number: box.number, driver: box.driver, ownerId: box.ownerId || null, slipPhotos: box.photos, day: box.day });
    if (!old) return setSent(done);
    toast.success(t('Saved'));
    goBack();
  });
  return { send, sent: sent && <Sent {...sent} /> };
}

function Sent({ truck, entryId }: { truck: Truck; entryId: string }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { can } = useWorkspace();
  const money = truckMoney(truck);
  const paid = sum(truck.drops, (d) => dropPaid(truck, d));
  return <Saved title={t('Send truck')} text={t("The truck is on the road. The buyers' balances are updated.")} entryId={entryId} again={t('Open truck')} onAgain={() => void navigate(`/trucks/${truck.id}`, { replace: true })}>
    {truck.number && <Line label={t('Truck')} value={truck.number} />}<Line label={t('Weight')} value={`${munn(truck.kg)} ${t('munn')}`} /><Line label={t('Buyers')} value={String(truck.drops.length)} />
    {can('SeeRates') && <Line label={t('Sale')} value={rs(money.sale)} />}
    {can('SeeRates') && paid > 0 && <Line label={t('Buyer paid')} value={rs(paid)} tone="good" />}
    {can('SeeProfit') && <Line label={t(money.profit < 0 ? 'Loss' : money.partners ? 'Your profit' : 'Profit')} value={rs(money.profit)} tone={money.profit >= 0 ? 'good' : 'bad'} />}
  </Saved>;
}
