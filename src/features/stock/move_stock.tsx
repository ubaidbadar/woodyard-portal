import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { munn, rupees } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Select } from '../../ui';
import { NumberField, noWeight, PhotosField, TextField, WeightField, weightKg } from '../shared/fields';
import FormPage from '../shared/form_page';
import { Line } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

export default function MoveStock() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { warehouses, repo } = useWorkspace();
  const first = params.get('from') ?? warehouses[0]?.id ?? '';
  const [fromId, setFrom] = useState(first);
  const [toId, setTo] = useState(warehouses.find((w) => w.id !== first)?.id ?? '');
  const [weight, setWeight] = useState(noWeight);
  const [truck, setTruck] = useState('');
  const [cost, setCost] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const { busy, error, errorOf, save, clear } = useSave();
  const kg = weightKg(weight);
  const from = warehouses.find((w) => w.id === fromId);
  const to = warehouses.find((w) => w.id === toId);
  const options = warehouses.map((w) => ({ value: w.id, label: `${w.name} · ${munn(w.stockKg)} ${t('munn')}` }));
  return <FormPage title={t('Move stock')} subtitle={t('From one warehouse to another')} note="Total stock stays same" action="Move" busy={busy} error={error} onEdit={clear}
    onSubmit={() => save(() => repo.moveStock(fromId, toId, kg, truck.trim(), rupees(cost), photos), () => void navigate(`/warehouses/${fromId}`, { replace: true }))}>
    <div className="grid gap-4 tab:grid-cols-2">
      <Select label={t('From warehouse')} value={fromId} options={options} onChange={(event) => { const next = event.target.value; if (next === toId) setTo(fromId); setFrom(next); }} />
      <Select label={t('To warehouse')} placeholder={t('Choose another warehouse')} value={toId} options={options.filter((o) => o.value !== fromId)} error={errorOf('toId')} onChange={(event) => setTo(event.target.value)} />
    </div>
    <WeightField label={t('Weight to move')} value={weight} onChange={setWeight} error={errorOf('weight')} />
    <div className="grid gap-4 tab:grid-cols-2">
      <TextField label={t('Truck (optional)')} placeholder="LEA-221" value={truck} onText={setTruck} />
      <NumberField label={t('Transport cost')} value={cost} onText={setCost} />
    </div>
    <PhotosField label={t('Add photo')} ids={photos} onChange={setPhotos} />
    {from && to && kg > 0 && <div className="space-y-2 rounded-control bg-tint p-3">
      <Line label={from.name} value={`${munn(from.stockKg)} → ${munn(from.stockKg - kg)}`} />
      <Line label={to.name} value={`${munn(to.stockKg)} → ${munn(to.stockKg + kg)}`} />
    </div>}
  </FormPage>;
}
