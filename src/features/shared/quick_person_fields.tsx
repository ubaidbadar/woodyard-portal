import { ContactRound } from 'lucide-react';
import { rateText, rupees } from '../../data/format';
import { blankPerson, UserError, type Person, type PersonType } from '../../data/model';
import type { Repo } from '../../data/repo';
import { useLanguage } from '../../i18n/language';
import { canPickContact, pickContact } from '../../utils/contacts';
import { useWorkspace } from '../workspace/workspace';
import CityField from './city_field';
import { NumberField, TextField } from './fields';

export interface QuickPerson { name: string; phone: string; city: string; rate: string; advance: string }
export const blankQuick = (city: string): QuickPerson => ({ name: '', phone: '', city, rate: '', advance: '' });

/** Saves a labourer, workshop or buyer with the few things asked here; photo, CNIC and the rest are on the full form. */
export function saveQuick(repo: Repo, type: PersonType, form: QuickPerson) {
  if (!form.name.trim()) throw new UserError('Type a name', 'name');
  if (!form.city) throw new UserError('Choose the city', 'city');
  const person: Person = { ...blankPerson, type, name: form.name, phone: form.phone, city: form.city, rate: rateText(form.rate) };
  return repo.savePerson(person, 0, type === 'Workshop' ? rupees(form.advance) : 0);
}

const rateLabel: Partial<Record<PersonType, string>> = { Labourer: 'Wage per munn', Workshop: 'Rate per munn' };

interface Props { type: PersonType; form: QuickPerson; onForm: (part: Partial<QuickPerson>) => void; errorOf: (field: string) => string | undefined }

/** Name, phone, city and rate, in the same places for everyone. Used by the first-time setup and inside the pick lists. */
export default function QuickPersonFields({ type, form, onForm, errorOf }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const text = (field: keyof QuickPerson) => ({ value: form[field], onText: (value: string) => onForm({ [field]: value }) });
  return <>
    <div className="flex items-end gap-2">
      <TextField label={t(type === 'Workshop' ? 'Workshop name' : 'Name')} {...text('name')} error={errorOf('name')} required autoFocus />
      {canPickContact() && <button type="button" className="btn btn-outline btn-icon shrink-0" aria-label={t('From contacts')} title={t('From contacts')}
        onClick={async () => { const contact = await pickContact(); if (contact) onForm(contact); }}><ContactRound aria-hidden="true" /></button>}
    </div>
    <TextField label={t('Phone')} type="tel" dir="ltr" placeholder="0300 1234567" {...text('phone')} error={errorOf('phone')} />
    <CityField value={form.city} onChange={(city) => onForm({ city })} error={errorOf('city')} />
    <div className="grid grid-cols-2 gap-3 *:only:col-span-2">
      {can('SeeRates') && <NumberField label={t(rateLabel[type] ?? 'Usual rate per munn')} {...text('rate')} />}
      {type === 'Workshop' && can('AddMoney') && <NumberField label={t('Advance given now')} {...text('advance')} />}
    </div>
  </>;
}
