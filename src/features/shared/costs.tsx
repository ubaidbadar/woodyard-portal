import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { rupees } from '../../data/format';
import type { Cost } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Group, NumberField, TextField } from './fields';

/** What a trip often costs besides loading and rent: one tap puts it on the page. */
const usual = ['Unloading', 'Food', 'Tea'];

/** The costs to save. One that was only tapped, with nothing typed, is not a cost. */
export const realCosts = (costs: Cost[]) => costs.filter((cost) => cost.amount > 0);

/** Unloading, food, tea: tap it and type the amount. "+" is for anything else. */
export default function Costs({ costs, onChange }: { costs: Cost[]; onChange: (costs: Cost[]) => void }) {
  const { t } = useLanguage();
  // The cost just tapped: its box takes the cursor.
  const [added, setAdded] = useState('');
  const more = usual.filter((label) => !costs.some((cost) => cost.label === label));
  return <Group label={t('Other costs')} action={<Modal title={t('Add cost')} component={({ open }) => <button type="button" className="btn btn-ghost btn-icon -me-3 text-ink" aria-label={t('Add cost')} title={t('Add cost')} onClick={open}><Plus aria-hidden="true" /></button>}>
    {(close) => <CostForm onAdd={(cost) => { onChange([...costs, cost]); close(); }} />}
  </Modal>}>
    {more.length > 0 && <div className="flex flex-wrap gap-2">{more.map((label) => <button key={label} type="button" className="chip" onClick={() => { onChange([...costs, { label, amount: 0 }]); setAdded(label); }}>{t(label)}</button>)}</div>}
    {costs.map((cost, i) => <div key={cost.label + i} className="flex items-center gap-2 pt-1">
      <span className="min-w-0 flex-1 truncate font-semibold text-ink"><bdi>{t(cost.label)}</bdi></span>
      <span className="w-32"><NumberField aria-label={`${t(cost.label)}, ${t('Amount')}`} placeholder="Rs 0" autoFocus={cost.label === added} value={cost.amount ? String(cost.amount) : ''} onText={(text) => onChange(costs.map((other, at) => (at === i ? { ...cost, amount: rupees(text) } : other)))} /></span>
      <button type="button" className="btn btn-ghost btn-icon -me-3 shrink-0 text-muted" aria-label={`${t('Remove')} ${t(cost.label)}`} title={t('Remove')} onClick={() => onChange(costs.filter((_, at) => at !== i))}><Trash2 aria-hidden="true" /></button>
    </div>)}
  </Group>;
}

function CostForm({ onAdd }: { onAdd: (cost: Cost) => void }) {
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const ready = label.trim() !== '' && rupees(amount) > 0;
  return <div className="space-y-4">
    <TextField label={t('What for')} placeholder={t('Toll, repair')} value={label} onText={setLabel} autoFocus />
    <NumberField label={t('Amount')} placeholder="Rs 0" value={amount} onText={setAmount} />
    <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => onAdd({ label: label.trim(), amount: rupees(amount) })}>{t('Add')}</button>
  </div>;
}
