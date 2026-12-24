import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { parseISO, subDays } from 'date-fns';
import { Camera, X } from 'lucide-react';
import { firebaseMessage } from '../../auth/firebase_error';
import { choosePhoto } from '../../data/photos';
import { munn, toDay, today, typed } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { FieldError } from '../../ui/field';
import { Chips, DatePicker } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import Photo from './photo';
import { Notice, NumberField, PhoneField, TextField } from './basics';

export { NumberField, PhoneField, TextField };

/** A day as yyyy-MM-dd, shown as "19 Dec 2026". Entries cannot be dated after today; `future` is for reminders. */
export function DateField({ label, value, onText, error, future = false, variant }: { label: string; value: string; onText: (day: string) => void; error?: string; future?: boolean; variant?: 'text' }) {
  const { t } = useLanguage();
  const now = parseISO(today());
  return <DatePicker label={label} variant={variant} error={error} selected={value && parseISO(value).toISOString()} onChange={(date) => onText(toDay(new Date(date)))} disablePast={future} max={future ? undefined : now}
    shortcuts={future ? undefined : ['Today', 'Yesterday', '2 days ago'].map((words, back) => ({ label: t(words), date: subDays(now, back) }))} />;
}

/** Title over a group of chips or switches. */
export function Group({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return <div className="space-y-1.5">
    <p className="text-[0.8125rem] font-semibold text-body">{label}</p>
    {children}
    <FieldError id="">{error}</FieldError>
  </div>;
}

export type WeightUnit = 'Munn' | 'Kg' | 'Mixed';
export interface Weight { unit: WeightUnit; munn: string; kg: string }
export const noWeight: Weight = { unit: 'Munn', munn: '', kg: '' };
export const weightKg = (w: Weight) => (w.unit === 'Kg' ? 0 : typed(w.munn) * KG_PER_MUNN) + (w.unit === 'Munn' ? 0 : typed(w.kg));

export function UnitChips({ unit, onChange }: { unit: WeightUnit; onChange: (unit: WeightUnit) => void }) {
  const { t } = useLanguage();
  return <Chips label={t('Weight')} options={[['Kg', t('Kg')], ['Munn', t('Munn')], ['Mixed', t('Munn + Kg')]] as const} value={unit} onChange={onChange} />;
}

export function WeightField({ label, value, onChange, error }: { label: string; value: Weight; onChange: (weight: Weight) => void; error?: string }) {
  const { t } = useLanguage();
  return <Group label={label} error={error}>
    <UnitChips unit={value.unit} onChange={(unit) => onChange({ ...value, unit })} />
    <div className="grid grid-cols-2 gap-3 pt-1">
      {value.unit !== 'Kg' && <NumberField label={t('Munn')} value={value.munn} onText={(text) => onChange({ ...value, munn: text })} />}
      {value.unit !== 'Munn' && <NumberField label={t('Kg')} value={value.kg} onText={(text) => onChange({ ...value, kg: text })} />}
    </div>
    {value.unit !== 'Munn' && weightKg(value) > 0 && <p className="text-sm text-muted">= {munn(weightKg(value))} {t('munn')}</p>}
  </Group>;
}

/** Choose, drop or paste pictures. They are saved with the record, not before. */
export function PhotosField({ label, ids, onChange, compact }: { label: string; ids: string[]; onChange: (ids: string[]) => void; compact?: boolean }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const [error, setError] = useState('');
  async function add(files: Iterable<File> | null | undefined) {
    const images = [...(files ?? [])].filter((file) => file.type.startsWith('image/'));
    if (!images.length) return;
    setError('');
    try {
      const added: string[] = [];
      for (const file of images) added.push(await choosePhoto(file));
      onChange([...ids, ...added]);
    } catch (problem) { setError(firebaseMessage(problem)); }
  }
  const onPaste = useEffectEvent((event: ClipboardEvent) => { if (!compact) void add(event.clipboardData?.files); });
  useEffect(() => {
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);
  const input = <input type="file" accept="image/*" multiple className="sr-only" aria-label={label} onChange={(event) => { void add(event.target.files); event.target.value = ''; }} />;
  if (compact) return <label className="btn btn-outline btn-icon relative has-focus-visible:outline-2" title={label}>
    {input}{ids.length ? <span className="amount text-accent">{ids.length}</span> : <Camera aria-hidden="true" className="text-accent" />}
  </label>;
  return <div className="space-y-2" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void add(event.dataTransfer.files); }}>
    <label className="btn btn-outline has-focus-visible:outline-2">{input}<Camera aria-hidden="true" className="text-accent" />{label}</label>
    {ids.length > 0 && <ul className="flex flex-wrap gap-2">
      {ids.map((id) => <li key={id} className="relative">
        <Photo base={base} id={id} alt={label} className="size-16 rounded-control" />
        <button type="button" aria-label={t('Remove photo')} className="absolute -end-1.5 -top-1.5 rounded-full bg-ink p-1 text-xs text-surface" onClick={() => onChange(ids.filter((other) => other !== id))}><X aria-hidden="true" /></button>
      </li>)}
    </ul>}
    {error && <Notice tone="bad">{error}</Notice>}
  </div>;
}

/** One square picture: a face or a logo. */
export function FaceField({ base, id, onChange, label, letters }: { base: string; id: string | null; onChange: (id: string | null) => void; label: string; letters: string }) {
  const { t } = useLanguage();
  const [error, setError] = useState('');
  return <div className="flex flex-wrap items-center gap-3">
    {id ? <Photo base={base} id={id} alt="" className="size-16 rounded-control" /> : <span className="inline-flex size-16 items-center justify-center rounded-control bg-hero-end text-xl font-extrabold text-on-accent" aria-hidden="true">{letters || <Camera />}</span>}
    <label className="btn btn-outline has-focus-visible:outline-2">
      <input type="file" accept="image/*" className="sr-only" onChange={async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try { onChange(await choosePhoto(file, true)); setError(''); } catch (problem) { setError(firebaseMessage(problem)); }
      }} />{label}
    </label>
    {id && <button type="button" className="btn btn-text" onClick={() => onChange(null)}>{t('Remove')}</button>}
    {error && <Notice tone="bad">{error}</Notice>}
  </div>;
}
