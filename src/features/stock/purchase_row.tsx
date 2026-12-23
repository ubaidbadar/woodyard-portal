import type { ReactNode } from 'react';
import { rs } from '../../data/format';
import { advanceLeft, onAccount, pickupBill, type Person, type Pickup } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { NumberField, PhotosField, TextField, type WeightUnit } from '../shared/fields';
import { Face } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

/** All on the account (cut from the advance, or owed), some cash now, or all cash now. */
export type Pay = 'Account' | 'Part' | 'Cash';
/** One purchase as typed. A cash purchase has no workshop, only a seller's name. */
export interface Purchase {
  id: string; workshop?: Person; seller: string; phone: string; munn: string; kg: string; rate: string; pay: Pay; part: string; photos: string[];
}

interface Props {
  row: Purchase;
  /** The same purchase as it will be saved. */
  pickup: Pickup;
  unit: WeightUnit;
  onChange: (part: Partial<Purchase>) => void;
  errorOf: (field: string) => string | undefined;
  remove: ReactNode;
}

/** A purchase on Stock in: who it is from, weight, rate and bill in one line, and how it is paid under it. */
export default function PurchaseRow({ row, pickup, unit, onChange, errorOf, remove }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const rates = can('SeeRates');
  const { workshop } = row;
  const later = onAccount(pickup);
  const left = workshop ? advanceLeft(workshop) - later : 0;
  const slips = <PhotosField compact label={t('Slip photos')} ids={row.photos} onChange={(photos) => onChange({ photos })} />;
  const standing = workshop && (!can('SeeAdvance') ? workshop.city : `${t(advanceLeft(workshop) >= 0 ? 'Advance' : 'You owe')} ${rs(advanceLeft(workshop))}`);
  /** What the bill leaves, beside it on a phone; a wide screen has it under "Check before you save". */
  const leaves = row.pay === 'Cash' ? [t('Paid in cash')] : !workshop ? [t('To pay later'), rs(later)] : can('SeeAdvance') ? [t(left >= 0 ? 'Advance left' : 'You owe'), rs(left)] : [];

  return <div className="pick-row">
    <div className="flex min-w-0 items-center gap-3 max-tab:col-span-2">
      {workshop ? <>
        <Face name={workshop.name} photo={workshop.photo} />
        <span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{workshop.name}</span><span className="sub">{standing}</span></span>
      </> : <div className="min-w-0 flex-1"><TextField label={t(row.pay === 'Cash' ? 'Seller name (optional)' : 'Seller name')} placeholder={t('Seller name')} value={row.seller} onText={(seller) => onChange({ seller })} error={errorOf('seller ' + row.id)} /></div>}
      <span className="flex tab:hidden">{slips}{remove}</span>
    </div>
    <div className={unit === 'Mixed' ? 'grid grid-cols-2 gap-1.5' : ''}>
      {unit !== 'Kg' && <NumberField className="tab:text-end" label={t('Munn')} value={row.munn} onText={(munn) => onChange({ munn })} error={errorOf('kg ' + row.id)} />}
      {unit !== 'Munn' && <NumberField className="tab:text-end" label={t('Kg')} value={row.kg} onText={(kg) => onChange({ kg })} error={unit === 'Kg' ? errorOf('kg ' + row.id) : undefined} />}
    </div>
    {rates && <NumberField className="tab:text-end" label={t('Rate per munn')} value={row.rate} onText={(rate) => onChange({ rate })} error={errorOf('rate ' + row.id)} />}
    {rates && <p className="flex items-baseline justify-between max-tab:col-span-2 tab:block tab:text-end"><span className="amount text-ink">{rs(pickupBill(pickup))}</span>
      {leaves.length > 0 && <span className={`text-[0.8125rem] font-semibold tab:hidden ${row.pay !== 'Cash' && (workshop ? left < 0 : later > 0) ? 'bad' : 'text-ink'}`}>{leaves[0]} <span className="amount">{leaves[1]}</span></span>}</p>}
    <span className="hidden justify-self-center tab:block">{slips}</span>
    <span className="hidden tab:block">{remove}</span>
    {rates && <Payment row={row} onChange={onChange} errorOf={errorOf} />}
  </div>;
}

/** Owing someone who is not a workshop means saving them, so without "Edit people" a cash purchase is always paid now. */
function Payment({ row, onChange, errorOf }: Pick<Props, 'row' | 'onChange' | 'errorOf'>) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  if (!row.workshop && !can('EditPeople')) return null;
  const account = ['Account', t(row.workshop && advanceLeft(row.workshop) > 0 ? 'Advance' : 'Pay later')] as const;
  const part = ['Part', t('Part cash')] as const;
  const cash = ['Cash', t('Cash now')] as const;
  const paid = row.pay === 'Part' && <NumberField label={t('Paid now')} value={row.part} onText={(text) => onChange({ part: text })} error={errorOf('part ' + row.id)} />;
  const phone = !row.workshop && row.pay !== 'Cash' && <TextField type="tel" dir="ltr" label={t('Phone (optional)')} placeholder="0300 1234567" value={row.phone} onText={(text) => onChange({ phone: text })} />;
  return <div className="col-span-full space-y-3">
    <Chips label={t('Payment')} options={row.workshop ? [account, part, cash] : [cash, part, account]} value={row.pay} onChange={(pay: Pay) => onChange({ pay })} />
    {(paid || phone) && <div className="grid gap-3 tab:grid-cols-2">{paid}{phone}</div>}
  </div>;
}
