import { rs } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import { Bar } from '../shared/parts';
import { Dot } from '../shared/split_bar';

/** The bar of a bill, with what is received, let go and still to take under it. */
export default function Received({ bill, received, letGo, bar = true, given = 0 }: { bill: number; received: number; letGo: number; bar?: boolean; given?: number }) {
  const { t } = useLanguage();
  const left = Math.max(0, bill - letGo - received);
  // He gave more than the bill is now: a truck that came back.
  const advance = Math.max(0, given - (bill - letGo));
  const line = (label: string, look: string, amount: number, tone = 'text-ink') => <li className="flex items-baseline justify-between gap-3"><span className="text-body"><Dot look={look} />{t(label)}</span><span className={`amount ${tone}`}>{rs(amount)}</span></li>;
  return <>
    {bar && <Bar part={bill > 0 ? received / bill : 0} owed />}
    <ul className="space-y-1.5 text-sm">
      {line('Received', 'bg-action', received + advance)}
      {letGo > 0 && line('Let go', 'bg-muted', letGo)}
      {advance > 0 ? line('His advance with you', 'bg-action', advance, 'good') : (left > 0 || letGo === 0) && line('Left to take', 'bg-debit', left, left > 0 ? 'bad' : undefined)}
    </ul>
  </>;
}
