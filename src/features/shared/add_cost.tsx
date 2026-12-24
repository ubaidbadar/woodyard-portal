import { useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import { rs, rupees } from '../../data/format';
import type { Cost } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { NumberField, TextField } from './fields';

/** What goes before it, the extra costs of a run or a truck, and "+ Add cost" at the end of the line. */
interface CostsProps { costs: Cost[]; onChange: (costs: Cost[]) => void; children?: ReactNode; placeholder?: string; hint?: string }

export default function Costs({ costs, onChange, children, placeholder, hint }: CostsProps) {
  const { t } = useLanguage();
  return <div className="flex flex-wrap items-end gap-2">
    {children}
    {costs.map((cost, i) => <span key={i} className="chip cursor-default">
      {cost.label} · <span className="amount">{rs(cost.amount)}</span>
      <button type="button" aria-label={t('Remove')} className="-me-1 cursor-pointer text-muted" onClick={() => onChange(costs.filter((_, other) => other !== i))}><X aria-hidden="true" /></button>
    </span>)}
    <Modal title={t('Add cost')} component={({ open }) => <button type="button" className="btn btn-outline ms-auto" onClick={open}><Plus aria-hidden="true" />{t('Add cost')}</button>}>
      {(close) => <CostForm placeholder={placeholder} hint={hint} onAdd={(cost) => { onChange([...costs, cost]); close(); }} />}
    </Modal>
  </div>;
}

function CostForm({ onAdd, placeholder, hint }: { onAdd: (cost: Cost) => void; placeholder?: string; hint?: string }) {
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const ready = label.trim() !== '' && rupees(amount) > 0;
  return <div className="space-y-4">
    <TextField label={t('What for')} placeholder={placeholder ?? t('Loader rickshaw, toll tax')} value={label} onText={setLabel} autoFocus />
    <NumberField label={t('Amount')} placeholder="0" value={amount} onText={setAmount} hint={hint} />
    <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => onAdd({ label: label.trim(), amount: rupees(amount) })}>{t('Add cost')}</button>
  </div>;
}
