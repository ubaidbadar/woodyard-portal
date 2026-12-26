import { useState } from 'react';
import { rs, rupees } from '../../data/format';
import { pickupBill } from '../../data/model';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { Line } from '../shared/parts';
import RateForm from './rate_form';

interface Props { name: string; kg: number; rate: number; usual: number; onDone: (rate: string) => void }

/** What one buyer pays per munn. Nothing changes on the page until "Done". */
export default function DropRate({ component, ...props }: Props & { component: OverlayTrigger }) {
  const { t } = useLanguage();
  return <Modal title={t('Rate')} component={component}>{(close) => <DropRateForm {...props} close={close} />}</Modal>;
}

function DropRateForm({ name, kg, rate, usual, onDone, close }: Props & { close: () => void }) {
  const { t } = useLanguage();
  const [text, setText] = useState(rate > 0 ? String(rate) : '');
  const { errorOf, save, clear } = useSave({ rate: rupees(text) <= 0 && 'Type the rate' });
  const bill = pickupBill({ kg, rate: rupees(text) });
  return <RateForm name={name} usual={usual} value={text} onText={setText} error={errorOf('rate')} autoFocus onInput={clear} onDone={() => void save(async () => { onDone(text); close(); })}>
    {bill > 0 && <Line label={t('Bill')} value={rs(bill)} strong />}
  </RateForm>;
}
