import { useState } from 'react';
import { useSearchParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { munn, rs, signedMunn } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Select, toast } from '../../ui';
import { Group, noWeight, PhotosField, WeightField, weightKg } from '../shared/fields';
import FormLayout, { Result } from '../shared/form_layout';
import { Line, Panel, signTone } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

const reasons = ['Dried', 'Wet', 'Waste', 'Spoiled', 'Theft', 'Recount'] as const;

/** After weighing: type what you counted and why. The change is kept in history. */
export default function CorrectStock() {
  const { t } = useLanguage();
  const leave = useLeave();
  const [params] = useSearchParams();
  const { warehouses, repo, can } = useWorkspace();
  const [id, setId] = useState(params.get('warehouse') ?? warehouses[0]?.id ?? '');
  const [weight, setWeight] = useState(noWeight);
  const [reason, setReason] = useState<(typeof reasons)[number]>('Dried');
  const [photos, setPhotos] = useState<string[]>([]);
  const counted = weightKg(weight);
  const w = warehouses.find((item) => item.id === id);
  const diff = w && counted > 0 ? counted - w.stockKg : 0;
  const form = useSave({ weight: counted <= 0 ? 'Type what you counted' : Math.abs(diff) < 0.001 && 'The app already says this. Nothing to correct.' });
  const { save, errorOf } = form;
  const difference = { label: t('Difference'), value: diff ? signedMunn(diff) : '0', tone: signTone(diff) };
  return <FormLayout title={t('Stock correction')} subtitle={t('After weighing, waste, drying')} form={form} boxes={['weight']} action={t('Save')} bar={{ ...difference, label: `${difference.label} (${t('munn')})` }}
    onSubmit={() => save(() => repo.correctStock(id, counted, reason, photos), () => { toast.success(`${w?.name} · ${t('Saved')}`); leave(`/warehouses/${id}`, '/warehouses'); })}
    summary={<>
      <Line label={`${t('App says')}${w ? ` · ${w.name}` : ''}`} value={`${munn(w?.stockKg ?? 0)} ${t('munn')}`} />
      <Line label={t('You counted')} value={counted > 0 ? `${munn(counted)} ${t('munn')}` : '—'} />
      <Result {...difference} label={`${difference.label} (${t('munn')})`} />
      {can('SeeRates') && w && <Line label={t('Worth about')} value={rs((Math.abs(diff) / KG_PER_MUNN) * w.avgCostPerMunn)} />}
      <p className="text-[0.8125rem] text-muted">{t('Saved in change history')}</p>
    </>}>
    <Panel><div className="space-y-3.5">
      {warehouses.length > 1 && <Select label={t('Warehouse')} value={id} options={warehouses.map((item) => ({ value: item.id, label: `${item.name} · ${munn(item.stockKg)} ${t('munn')}` }))} onChange={(event) => setId(event.target.value)} />}
      <WeightField label={t('You counted')} value={weight} onChange={setWeight} error={errorOf('weight')} />
      <Group label={t('Reason')}><Chips label={t('Reason')} options={reasons.map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} /></Group>
      <PhotosField label={t('Add photo of weighing')} ids={photos} onChange={setPhotos} />
    </div></Panel>
  </FormLayout>;
}
