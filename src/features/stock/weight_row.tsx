import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { rs } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import { NumberField, type WeightUnit } from '../shared/fields';
import type { WeightCells } from './weights';

interface WeightRowProps<T extends WeightCells> {
  row: T;
  name: string;
  unit: WeightUnit;
  /** Just added: its weight box takes the cursor. */
  added: boolean;
  onChange: (row: T) => void;
  onRemove: () => void;
  /** The rate under the name, for someone who may see it. */
  children: ReactNode;
}

/** One workshop or buyer: the name, the rate as a small text button, the weight box, and the bin that takes it away. */
export default function WeightRow<T extends WeightCells>({ row, name, unit, added, onChange, onRemove, children }: WeightRowProps<T>) {
  const { t } = useLanguage();
  const both = unit === 'Mixed';
  const box = (field: 'munn' | 'kg', label: string, focus: boolean) => <div className={both ? 'w-16' : 'w-22'}>
    <NumberField aria-label={`${name}, ${label}`} placeholder={both ? label : '0'} autoFocus={added && focus} className="px-3!" value={row[field]} onText={(text) => onChange({ ...row, [field]: text })} />
  </div>;
  return <div className="flex items-center gap-2 border-b border-line py-2.5 last:border-b-0">
    <div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink"><bdi>{name}</bdi></p>{children}</div>
    {unit !== 'Kg' && box('munn', t('Munn'), true)}
    {unit !== 'Munn' && box('kg', t('Kg'), unit === 'Kg')}
    <button type="button" className="btn btn-ghost btn-icon -mx-2 shrink-0 text-muted" aria-label={`${t('Remove')} ${name}`} title={t('Remove')} onClick={onRemove}><Trash2 aria-hidden="true" /></button>
  </div>;
}

/** Rarely changed, so it is green text; red when a weight waits for it. `more` is how it is paid. */
export function RateText({ id, rate, missing, more, onClick }: { id: string; rate: number; missing: boolean; more?: string; onClick: () => void }) {
  const { t } = useLanguage();
  return <button type="button" data-rate={id} onClick={onClick} className={`min-h-8 cursor-pointer text-start text-[0.8125rem] font-semibold ${missing ? 'bad' : 'text-accent'}`}>
    {[rate > 0 ? `${rs(rate)} ${t('per munn')}` : t('Add rate'), more].filter(Boolean).join(' · ')}
  </button>;
}
/** Opens the rate of a row from elsewhere, such as the save button when it is missing. */
export const askRate = (id: string) => document.querySelector<HTMLButtonElement>(`[data-rate="${CSS.escape(id)}"]`)?.click();

/** "Ali Workshop removed · Undo", for a few seconds after a row is taken away. */
export function UndoBar({ name, onUndo }: { name: string; onUndo: () => void }) {
  const { t } = useLanguage();
  return <div role="status" className="flex items-center justify-between gap-3 rounded-control bg-ink py-1 ps-4 pe-1.5 text-sm font-semibold text-surface">
    <span className="min-w-0 truncate"><bdi>{name}</bdi> {t('removed')}</span>
    <button type="button" className="min-h-11 cursor-pointer px-3 font-bold underline" onClick={onUndo}>{t('Undo')}</button>
  </div>;
}
