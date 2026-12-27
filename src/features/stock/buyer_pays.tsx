import type { ReactNode } from 'react';
import { rs, rupees } from '../../data/format';
import type { TruckDrop } from '../../data/model';
import { dropBill } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Card, SegmentedControl } from '../../ui';
import { Group, MoneyField } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import { paidOn, type BuyerPays as Pays, type Paying } from './truck_rows';

/** What the buyers give now, right on the page: it is different for every truck. Only for who sees the bills and may take money. */
export default function BuyersPay({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  if (!can('SeeRates') || !can('AddMoney')) return null;
  return <Group label={t('Payment from buyer')}><Card padding="none" className="px-4 py-1">{children}</Card></Group>;
}

interface BuyerPaysProps {
  /** Said when more than one buys. */
  name?: string;
  drop: TruckDrop;
  value: Paying;
  onChange: (value: Paying) => void;
  error?: string;
}

/** Nothing, an advance or all of one buyer's bill, and what is left of it. */
export function BuyerPays({ name, drop, value, onChange, error }: BuyerPaysProps) {
  const { t } = useLanguage();
  const bill = dropBill(drop);
  const left = bill - Math.min(bill, paidOn(value, bill));
  return <div className="space-y-3 border-b border-line py-3 last:border-b-0">
    {name && <p className="truncate font-semibold text-ink"><bdi>{name}</bdi></p>}
    <SegmentedControl<Pays> aria-label={name ? `${t('Payment from buyer')}, ${name}` : t('Payment from buyer')} options={[['None', t('Not paid')], ['Part', t('Advance')], ['Full', t('Paid')]]} value={value.pay} onChange={(pay) => onChange({ ...value, pay })} />
    {value.pay === 'Part' && <MoneyField label={t('Advance received')} value={value.part} onText={(part) => onChange({ ...value, part })} error={error} autoFocus={!rupees(value.part)} />}
    {bill > 0 && <p className="flex flex-wrap items-baseline justify-between gap-2 text-[0.8125rem] text-muted">
      <span>{t('Bill')} <b className="amount font-semibold text-ink">{rs(bill)}</b></span>
      <span>{left > 0 ? <>{t('Still to take')} <b className="amount bad font-semibold">{rs(left)}</b></> : <b className="good font-semibold">{t('Added to cash in hand')}</b>}</span>
    </p>}
  </div>;
}
