import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { rs, rupees } from '../../data/format';
import type { Cost } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { NumberField, TextField } from './fields';

/** The extra costs of a run or a truck, and "+ Add cost". */
export default function Costs({ costs, onChange }: { costs: Cost[]; onChange: (costs: Cost[]) => void }) {
  const { t } = useLanguage();
  return <div className="flex flex-wrap items-center gap-2">
    {costs.map((cost, i) => <span key={i} className="chip cursor-default">
      {cost.label} · <span className="amount">{rs(cost.amount)}</span>
      <button type="button" aria-label={t('Remove')} className="-me-1 cursor-pointer text-muted" onClick={() => onChange(costs.filter((_, other) => other !== i))}><X aria-hidden="true" /></button>
    </span>)}
    <Modal title={t('Add cost')} component={({ open }) => <button type="button" className="btn btn-outline ms-auto" onClick={open}><Plus aria-hidden="true" />{t('Add cost')}</button>}
      footer={undefined}>
      <CostForm onAdd={(cost) => onChange([...costs, cost])} />
    </Modal>
  </div>;
}

function CostForm({ onAdd }: { onAdd: (cost: Cost) => void }) {
  const { t } = useLanguage();
  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [added, setAdded] = useState('');
  const ready = label.trim() !== '' && rupees(amount) > 0;
  return <div className="space-y-4">
    <TextField label={t('What for')} placeholder={t('Loader rickshaw, toll tax')} value={label} onText={setLabel} autoFocus />
    <NumberField label={t('Amount')} placeholder="0" value={amount} onText={setAmount} />
    {added && <p role="status" className="text-sm text-accent">{t('Added')}: {added}</p>}
    <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => { onAdd({ label: label.trim(), amount: rupees(amount) }); setAdded(label.trim()); setLabel(''); setAmount(''); }}>{t('Add cost')}</button>
  </div>;
}
