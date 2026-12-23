import type { ReactNode } from 'react';
import { Banknote } from 'lucide-react';
import { munn, rs } from '../../data/format';
import { advanceLeft, pickupBill, type Person, type Pickup } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { NumberField, PhoneField, PhotosField, TextField, type WeightUnit } from '../shared/fields';
import { Face, RowText } from '../shared/parts';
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

/** A purchase on Stock in: who it is from, then weight, rate and bill, then how it is paid. */
export default function PurchaseRow({ row, pickup, unit, onChange, errorOf, remove }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const rates = can('SeeRates');
  const { workshop } = row;
  const standing = workshop && (!can('SeeAdvance') ? workshop.city : `${t(advanceLeft(workshop) >= 0 ? 'Advance' : 'You owe')} ${rs(advanceLeft(workshop))}`);
  const kgError = errorOf('kg ' + row.id);

  return <div className="space-y-3 border-b border-line py-4 first:pt-0">
    <div className="flex items-center gap-3">
      {workshop ? <Face name={workshop.name} photo={workshop.photo} /> : <span className="icon-tile size-9"><Banknote aria-hidden="true" /></span>}
      <RowText title={workshop?.name ?? t('Cash purchase')} detail={standing ?? t('Not from a workshop')} />
      <PhotosField compact label={t('Slip photos')} ids={row.photos} onChange={(photos) => onChange({ photos })} />
      {remove}
    </div>
    <div className="grid grid-cols-2 items-start gap-3 tab:grid-cols-[repeat(auto-fit,minmax(7.5rem,1fr))]">
      {unit !== 'Kg' && <NumberField autoFocus label={t('Munn')} value={row.munn} onText={(munn) => onChange({ munn })} error={kgError} />}
      {unit !== 'Munn' && <NumberField autoFocus={unit === 'Kg'} label={t('Kg')} value={row.kg} onText={(kg) => onChange({ kg })} error={unit === 'Kg' ? kgError : undefined} hint={pickup.kg > 0 ? `= ${munn(pickup.kg)} ${t('munn')}` : undefined} />}
      {rates && <NumberField label={t('Rate per munn')} value={row.rate} onText={(rate) => onChange({ rate })} error={errorOf('rate ' + row.id)} />}
      {rates && <p className="max-tab:col-span-2 max-tab:flex max-tab:items-baseline max-tab:justify-between"><span className="block text-[0.8125rem] leading-normal font-semibold text-body">{t('Bill')}</span><span className="amount block text-start text-lg font-extrabold text-ink tab:pt-3">{rs(pickupBill(pickup))}</span></p>}
    </div>
    {!workshop && <div className="grid gap-3 tab:grid-cols-2">
      <TextField label={t(row.pay === 'Cash' ? 'Seller name (optional)' : 'Seller name')} value={row.seller} onText={(seller) => onChange({ seller })} error={errorOf('seller ' + row.id)} />
      {row.pay !== 'Cash' && <PhoneField label={t('Phone (optional)')} value={row.phone} onText={(phone) => onChange({ phone })} />}
    </div>}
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
  return <div className="space-y-3">
    <Chips label={t('Payment')} options={row.workshop ? [account, part, cash] : [cash, part, account]} value={row.pay} onChange={(pay: Pay) => onChange({ pay })} />
    {paid && <div className="grid grid-cols-2 gap-3">{paid}</div>}
  </div>;
}
