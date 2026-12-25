import { useState } from 'react';
import { rs, rupees } from '../../data/format';
import { pickupBill } from '../../data/model';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { NumberField } from '../shared/fields';
import { Line } from '../shared/parts';

interface Props { name: string; kg: number; rate: number; usual: number; onDone: (rate: string) => void }

/** What one buyer pays per munn. Nothing changes on the page until "Done". */
export default function DropRate({ component, ...props }: Props & { component: OverlayTrigger }) {
  const { t } = useLanguage();
  return <Modal title={t('Rate')} component={component}>{(close) => <RateForm {...props} close={close} />}</Modal>;
}

function RateForm({ name, kg, rate, usual, onDone, close }: Props & { close: () => void }) {
  const { t } = useLanguage();
  const [text, setText] = useState(rate > 0 ? String(rate) : '');
  const { errorOf, save, clear } = useSave({ rate: rupees(text) <= 0 && 'Type the rate' });
  const bill = pickupBill({ kg, rate: rupees(text) });
  // Not a <form>: this pop-up sits inside the Send truck form.
  return <div className="space-y-4" onInput={clear}>
    <p className="font-bold text-ink"><bdi>{name}</bdi></p>
    <NumberField label={t('Rate per munn')} placeholder="Rs 0" value={text} onText={setText} error={errorOf('rate')} autoFocus
      hint={usual > 0 ? `${t('Usual rate')} ${rs(usual)}. ${t('A new rate is kept for next time.')}` : undefined} />
    {bill > 0 && <Line label={t('Bill')} value={rs(bill)} strong />}
    <button type="button" className="btn btn-primary w-full" onClick={() => void save(async () => { onDone(text); close(); })}>{t('Done')}</button>
  </div>;
}
