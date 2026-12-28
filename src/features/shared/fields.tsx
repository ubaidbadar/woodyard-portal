import { useEffect, useEffectEvent, useState, type HTMLAttributes, type ReactNode } from 'react';
import { parseISO, subDays } from 'date-fns';
import { Camera, Pencil, Plus, Trash2 } from 'lucide-react';
import { firebaseMessage } from '../../auth/firebase_error';
import { choosePhoto } from '../../data/photos';
import { toDay, today, typed } from '../../data/format';
import { KG_PER_MUNN } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { FieldError } from '../../ui/field';
import { Star } from '../../ui/label';
import { Card, DatePicker, SegmentedControl, Toggle, type ToggleProps } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import Photo from './photo';
import { MoneyField, Notice, NumberField, PhoneField, TextField } from './basics';

export { MoneyField, NumberField, PhoneField, TextField };

/** A day as yyyy-MM-dd, shown as "19 Dec 2026". Entries cannot be dated after today; `future` is for reminders. */
export function DateField({ label, value, onText, error, future = false, variant }: { label: string; value: string; onText: (day: string) => void; error?: string; future?: boolean; variant?: 'text' }) {
  const { t } = useLanguage();
  const now = parseISO(today());
  return <DatePicker title={t('Choose date')} label={label} variant={variant} error={error} selected={value && parseISO(value).toISOString()} onChange={(date) => onText(toDay(new Date(date)))} disablePast={future} max={future ? undefined : now}
    shortcuts={future ? undefined : ['Today', 'Yesterday', '2 days ago'].map((words, back) => ({ label: t(words), date: subDays(now, back) }))} />;
}

/** Title over a group of chips or switches. `action` is a small icon button at the end of its line. */
export function Group({ label, action, error, required, children, ...props }: HTMLAttributes<HTMLDivElement> & { label: string; action?: ReactNode; error?: string; required?: boolean }) {
  const title = <p className="text-note font-semibold text-body">{label}<Star shown={required} /></p>;
  return <div className="space-y-1.5" {...props}>
    {action ? <div className="label-line -my-1.5 flex items-center justify-between gap-3">{title}{action}</div> : title}
    {children}
    <FieldError id="">{error}</FieldError>
  </div>;
}

/** The words, and a switch at the end of the line. */
export const SwitchRow = (props: ToggleProps) => <Toggle {...props} className="flex! flex-row-reverse justify-between" />;

/** The boxes of a form that belong together: name and photo, how to reach them, money. */
export const FormCard = ({ children }: { children: ReactNode }) => <Card className="space-y-3.5">{children}</Card>;

export type WeightUnit = 'Munn' | 'Kg' | 'Mixed';
export interface Weight { unit: WeightUnit; munn: string; kg: string }
export const noWeight: Weight = { unit: 'Kg', munn: '', kg: '' };
export const weightKg = (w: Weight) => Number(((w.unit === 'Kg' ? 0 : typed(w.munn) * KG_PER_MUNN) + (w.unit === 'Munn' ? 0 : typed(w.kg))).toFixed(4));

/** Kg, munn, or both. */
export function useUnits() {
  const { t } = useLanguage();
  return [['Kg', t('Kg')], ['Munn', t('Munn')], ['Mixed', t('Munn + Kg')]] as const;
}

export function WeightField({ label, value, onChange, error }: { label: string; value: Weight; onChange: (weight: Weight) => void; error?: string }) {
  const { t } = useLanguage();
  const box = (field: 'munn' | 'kg', name: string) => <NumberField label={value.unit === 'Mixed' ? name : undefined} aria-label={`${label}, ${name}`} placeholder="0" value={value[field]} onText={(text) => onChange({ ...value, [field]: text })} />;
  return <Group label={label} error={error}>
    <SegmentedControl aria-label={t('Weight')} options={useUnits()} value={value.unit} onChange={(unit) => onChange({ ...value, unit })} />
    <div className="grid auto-cols-fr grid-flow-col gap-3 pt-1">
      {value.unit !== 'Kg' && box('munn', t('Munn'))}
      {value.unit !== 'Munn' && box('kg', t('Kg'))}
    </div>
  </Group>;
}

/** Makes the chosen pictures small enough to keep and gives their ids. */
async function choosePhotos(files: Iterable<File> | null | undefined) {
  const added: string[] = [];
  for (const file of files ?? []) if (file.type.startsWith('image/')) added.push(await choosePhoto(file));
  return added;
}

/** The camera at the end of a line. */
export function CameraButton({ label, onFiles, className = '' }: { label: string; onFiles: (files: FileList | null) => void; className?: string }) {
  return <label className={`btn btn-ghost btn-icon shrink-0 text-ink has-focus-visible:outline-2 ${className}`} title={label}>
    <input type="file" accept="image/*" multiple className="sr-only" aria-label={label} onChange={(event) => { onFiles(event.target.files); event.target.value = ''; }} /><Camera aria-hidden="true" />
  </label>;
}

/** Choosing pictures, with what went wrong. */
export function usePhotos(onAdd: (ids: string[]) => void) {
  const [error, setError] = useState('');
  const add = (files: Iterable<File> | null | undefined) => void choosePhotos(files).then((ids) => { setError(''); if (ids.length) onAdd(ids); }, (problem) => setError(firebaseMessage(problem)));
  return { add, error };
}

/** Choose, drop or paste pictures. They are saved with the record, not before. */
export function PhotosField({ label, ids, onChange }: { label: string; ids: string[]; onChange: (ids: string[]) => void }) {
  const { t } = useLanguage();
  const { base } = useWorkspace();
  const { add, error } = usePhotos((added) => onChange([...ids, ...added]));
  const onPaste = useEffectEvent((event: ClipboardEvent) => add(event.clipboardData?.files));
  useEffect(() => {
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);
  return <Group onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); add(event.dataTransfer.files); }} label={label} action={<CameraButton className="-me-3" label={label} onFiles={add} />}>
    {ids.length > 0 && <ul className="flex flex-wrap gap-3">
      {ids.map((id) => <li key={id} className="relative">
        <Photo base={base} id={id} alt={label} className="size-18 rounded-control" />
        <button type="button" aria-label={t('Remove photo')} title={t('Remove photo')} className="absolute -end-2 -top-2 cursor-pointer rounded-full bg-surface p-1.5 text-sm text-debit shadow-card" onClick={() => onChange(ids.filter((other) => other !== id))}><Trash2 aria-hidden="true" /></button>
      </li>)}
    </ul>}
    {error && <Notice tone="bad">{error}</Notice>}
  </Group>;
}

/** The one picture of a form, as in the app: round and in the middle, with a small plus or pencil on it and the words under it. A tap chooses another.
 * On a card it is small, at the start of the line, with `beside` ("Workshop photo") and the words next to it. */
export function FaceField({ base, id, onChange, logo = false, beside }: { beside?: string; base: string; id: string | null; onChange: (id: string | null) => void; /** The words say "logo". */ logo?: boolean }) {
  const { t } = useLanguage();
  const [error, setError] = useState('');
  const words = t(logo ? (id ? 'Change logo' : 'Add logo') : id ? 'Change photo' : 'Add photo');
  const Badge = id ? Pencil : Plus;
  const size = beside ? 'size-14' : 'size-24';
  return <div className="space-y-2">
    <div className={beside ? 'flex items-center justify-between gap-3' : 'flex flex-col items-center gap-1'}>
      <label className={`flex cursor-pointer items-center rounded-card has-focus-visible:outline-2 ${beside ? 'min-w-0 flex-1 gap-3.5' : 'flex-col gap-2'}`}>
        <input type="file" accept="image/*" className="sr-only" aria-label={words} onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try { onChange(await choosePhoto(file, true)); setError(''); } catch (problem) { setError(firebaseMessage(problem)); }
        }} />
        <span className="relative" aria-hidden="true">
          {id ? <Photo base={base} id={id} alt="" className={`${size} rounded-full`} /> : <span className={`icon-tile ${size} rounded-full ${beside ? 'text-xl' : 'text-[1.75rem]'}`}><Camera /></span>}
          <span className={`absolute end-0 bottom-0 flex items-center justify-center rounded-full border-3 bg-action text-on-accent ${beside ? 'size-6.5 border-surface text-[0.6875rem]' : 'size-8.5 border-canvas text-sm'}`}><Badge strokeWidth={2.4} /></span>
        </span>
        <span aria-hidden="true">
          {beside && <span className="block font-semibold text-ink">{beside}</span>}
          <span className={`font-semibold text-accent ${beside ? 'text-note' : 'text-sm'}`}>{words}</span>
        </span>
      </label>
      {id && <button type="button" className="btn btn-text bad min-h-9 text-sm" onClick={() => onChange(null)}>{t(logo ? 'Remove logo' : 'Remove photo')}</button>}
    </div>
    {error && <Notice tone="bad">{error}</Notice>}
  </div>;
}
