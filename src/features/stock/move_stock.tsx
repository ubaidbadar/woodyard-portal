import { useState } from 'react';
import { useSearchParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { munn, rupees } from '../../data/format';
import { sum, type Warehouse } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Select, toast } from '../../ui';
import { NumberField, noWeight, PhotosField, TextField, WeightField, weightKg } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

export default function MoveStock() {
  const { t } = useLanguage();
  const leave = useLeave();
  const [params] = useSearchParams();
  const { warehouses, everyWarehouse, repo } = useWorkspace();
  const first = params.get('from') ?? warehouses[0]?.id ?? '';
  const [fromId, setFrom] = useState(first);
  const [toId, setTo] = useState(everyWarehouse.find((w) => w.id !== first)?.id ?? '');
  const [weight, setWeight] = useState(noWeight);
  const [truck, setTruck] = useState('');
  const [cost, setCost] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const kg = weightKg(weight);
  const from = warehouses.find((w) => w.id === fromId);
  const to = everyWarehouse.find((w) => w.id === toId);
  const form = useSave({ toId: !to && 'Choose another warehouse', weight: kg <= 0 ? 'Type the weight' : from && kg > from.stockKg && 'There is not that much in this warehouse.' });
  const { save, errorOf } = form;
  const options = (list: Warehouse[]) => list.map((w) => ({ value: w.id, label: `${w.name} · ${munn(w.stockKg)} ${t('munn')}` }));
  return <FormLayout title={t('Move stock')} subtitle={t('From one warehouse to another')} form={form} boxes={['toId', 'weight']} action={t('Move stock')}
    bar={{ label: t('Weight to move'), value: `${munn(kg)} ${t('munn')}` }}
    onSubmit={() => save(() => repo.moveStock(fromId, toId, kg, truck.trim(), rupees(cost), photos), () => { toast.success(`${t('Moved')} · ${munn(kg)} ${t('munn')}`); leave(`/warehouses/${fromId}`, '/warehouses'); })}
    summary={<>
      {from && <Line label={`${from.name} · ${t('after')}`} value={`${munn(from.stockKg)} → ${munn(from.stockKg - kg)}`} tone={kg > from.stockKg ? 'bad' : undefined} />}
      {to && <Line label={`${to.name} · ${t('after')}`} value={`${munn(to.stockKg)} → ${munn(to.stockKg + kg)}`} />}
      <Result label={t('Total stock')} value={`${munn(sum(everyWarehouse, (w) => w.stockKg))} ${t('munn')}`} />
      <p className="text-[0.8125rem] text-muted">{t('Total stock stays same')}</p>
    </>}>
    <Panel><div className="space-y-3.5">
      <div className="grid gap-3 tab:grid-cols-2">
        <Select label={t('From warehouse')} value={fromId} options={options(warehouses)} onChange={(event) => { const next = event.target.value; if (next === toId) setTo(fromId); setFrom(next); }} />
        <Select label={t('To warehouse')} placeholder={t('Choose another warehouse')} value={toId} options={options(everyWarehouse.filter((w) => w.id !== fromId))} error={errorOf('toId')} onChange={(event) => setTo(event.target.value)} />
      </div>
      <WeightField label={t('Weight to move')} value={weight} onChange={setWeight} error={errorOf('weight')} />
    </div></Panel>
    <Panel><div className="space-y-3.5">
      <div className="grid gap-3 tab:grid-cols-2">
        <TextField label={t('Truck (optional)')} placeholder="LEA-221" value={truck} onText={setTruck} />
        <NumberField label={t('Transport cost')} placeholder="Rs 0" value={cost} onText={setCost} />
      </div>
      <PhotosField label={t('Add photo')} ids={photos} onChange={setPhotos} />
    </div></Panel>
  </FormLayout>;
}
