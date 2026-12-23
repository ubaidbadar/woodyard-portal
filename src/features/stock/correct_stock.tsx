import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { munn, rs, signedMunn } from '../../data/format';
import { KG_PER_MUNN, UserError } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select } from '../../ui';
import { Group, noWeight, PhotosField, WeightField, weightKg } from '../shared/fields';
import FormPage from '../shared/form_page';
import { Line, signTone } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

const reasons = ['Dried', 'Wet', 'Waste', 'Spoiled', 'Theft', 'Recount'] as const;

/** After weighing: type what you counted and why. The change is kept in history. */
export default function CorrectStock() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { warehouses, repo, can } = useWorkspace();
  const [id, setId] = useState(params.get('warehouse') ?? warehouses[0]?.id ?? '');
  const [weight, setWeight] = useState(noWeight);
  const [reason, setReason] = useState<(typeof reasons)[number]>('Dried');
  const [photos, setPhotos] = useState<string[]>([]);
  const { busy, error, errorOf, save, clear } = useSave();
  const counted = weightKg(weight);
  const w = warehouses.find((item) => item.id === id);
  const diff = w && counted > 0 ? counted - w.stockKg : 0;
  return <FormPage title={t('Stock correction')} subtitle={t('After weighing, waste, drying')} note="Saved in change history" busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    if (counted <= 0) throw new UserError('Type what you counted', 'weight');
    await repo.correctStock(id, counted, reason, photos);
  }, () => void navigate(`/warehouses/${id}`, { replace: true }))}>
    <Select label={t('Warehouse')} value={id} options={warehouses.map((item) => ({ value: item.id, label: `${item.name} · ${t('App says')} ${munn(item.stockKg)} ${t('munn')}` }))} onChange={(event) => setId(event.target.value)} />
    <WeightField label={t('You counted')} value={weight} onChange={setWeight} error={errorOf('weight')} />
    {diff !== 0 && w && <div className="space-y-2 rounded-control bg-tint p-3">
      <Line label={`${t('Difference')} (${t('munn')})`} value={signedMunn(diff)} tone={signTone(diff)} strong />
      {can('SeeRates') && <Line label={t('about')} value={rs((Math.abs(diff) / KG_PER_MUNN) * w.avgCostPerMunn)} />}
    </div>}
    <Group label={t('Reason')}><Chips label={t('Reason')} options={reasons.map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} /></Group>
    <PhotosField label={t('Add photo of weighing')} ids={photos} onChange={setPhotos} />
  </FormPage>;
}
