import { rs } from '../../data/format';
import { advanceLeft, pickupBill, ratePerMunn, type Person } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal, SegmentedControl } from '../../ui';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { Group, MoneyField, PhoneField, TextField, type WeightUnit } from '../shared/fields';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import { rowProblems, toPickup, type Pay, type Purchase } from './stock_rows';
import RateForm from './rate_form';
import WhoseProfit from './whose_profit';
import useFields from '../../hooks/useFields';

export interface Sharing {
  /** What a partner gets of its profit; 0 when it is only yours, nothing where nobody shares. */
  percent?: number;
  /** Who shares it, or ONLY_MINE, where that can be chosen. */
  partner?: string;
  /** What the stock in being changed already cut from the advance. */
  owed?: number;
}
interface Props extends Sharing { name: string; row: Purchase; workshop?: Person; unit: WeightUnit; onDone: (row: Purchase) => void }

/** The rate and how it is paid. Both are rarely changed, so they wait behind the rate under the name. */
export default function RateSheet({ component, ...props }: Props & { component: OverlayTrigger }) {
  const { t } = useLanguage();
  return <Modal title={t('Rate and payment')} component={component}>{(close) => <PurchaseRateForm {...props} close={close} />}</Modal>;
}

function PurchaseRateForm({ name, row, workshop, unit, percent, partner, owed = 0, onDone, close }: Props & { close: () => void }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const usual = ratePerMunn(workshop);
  // Nothing changes on the page until "Done".
  const [draft, set] = useFields<Purchase>(() => ({ ...row, rate: row.rate || String(usual ?? '') }));
  const pickup = toPickup(draft, unit, draft.rate ? workshop : undefined);
  const { errorOf, save, clear } = useSave(rowProblems(draft, pickup, true));
  // The usual rate stays blank in the row; any other becomes the usual rate when the stock in is saved.
  const done = () => save(async () => { onDone({ ...draft, rate: Number(draft.rate.replace(/,/g, '')) === usual ? '' : draft.rate }); close(); });

  const bill = pickupBill(pickup);
  const rest = draft.pay === 'Cash' ? 0 : draft.pay === 'Part' ? Math.max(0, bill - (pickup.paidPart ?? 0)) : bill;
  const had = Math.max(0, workshop ? advanceLeft(workshop) + owed : 0);
  const left = had - rest;
  const advance = (amount: number) => (can('SeeAdvance') ? rs(amount) : HIDDEN);
  const after = draft.pay === 'Cash' ? t('Paid in cash') : draft.cash ? `${t('To pay later')} ${rs(rest)}` : `${t(left >= 0 ? 'Advance left' : 'You owe')} ${advance(Math.abs(left))}`;
  const account = ['Account', t(!draft.cash && had > 0 ? 'Advance' : 'Pay later')] as const;
  const part = ['Part', t('Part cash')] as const;
  const cash = ['Cash', t('Cash now')] as const;

  return <RateForm name={name} usual={usual} value={draft.rate} onText={(rate) => set({ rate })} error={errorOf('rate')} onInput={clear} onDone={done}>
    {/* Owing someone who is not a workshop means saving them, which needs "Edit people". */}
    {(!draft.cash || can('EditPeople')) && <Group label={t('Payment')}>
      <SegmentedControl aria-label={t('Payment')} options={draft.cash ? [cash, part, account] : [account, part, cash]} value={draft.pay} onChange={(pay: Pay) => set({ pay })} />
    </Group>}
    {draft.pay === 'Part' && <MoneyField label={t('Paid now')} value={draft.part} onText={(text) => set({ part: text })} error={errorOf('part')} />}
    {draft.cash && <TextField label={t(draft.pay === 'Cash' ? 'Seller name (optional)' : 'Seller name')} value={draft.seller} onText={(seller) => set({ seller })} error={errorOf('seller')} />}
    {draft.cash && draft.pay !== 'Cash' && <PhoneField label={t('Phone (optional)')} value={draft.phone} onText={(phone) => set({ phone })} />}
    {partner && <WhoseProfit value={draft.chosen || partner} partner={partner} percent={percent} onChange={(chosen) => set({ chosen })} />}
    {bill > 0 && <p className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-bold text-ink">{t('Bill')} <span className="amount">{rs(bill)}</span></span>
      <span className="text-note font-semibold text-muted">{after}</span></p>}
  </RateForm>;
}
