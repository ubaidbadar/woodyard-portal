import { ContactRound } from 'lucide-react';
import { rateText, rupees } from '../../data/format';
import { blankPerson, UserError, type Person, type PersonType } from '../../data/model';
import { noNames, toNames, type Names } from '../../data/names';
import type { Repo } from '../../data/repo';
import { useLanguage } from '../../i18n/language';
import { canPickContact, pickContact } from '../../utils/contacts';
import { useWorkspace } from '../workspace/workspace';
import CityField from './city_field';
import { NumberField, TextField } from './fields';
import NameFields from './name_fields';

export interface QuickPerson { names: Names; phone: string; cityId: string; rate: string; advance: string }
export const blankQuick = (cityId: string): QuickPerson => ({ names: noNames, phone: '', cityId, rate: '', advance: '' });

/** What is typed as the name so far, in either language. */
export const nameOf = (form: QuickPerson) => (form.names.en || form.names.ur).trim();

/** Saves a labourer, workshop or buyer with the few things asked here; photo, CNIC and the rest are on the full form. */
export function saveQuick(repo: Repo, type: PersonType, form: QuickPerson) {
  if (!nameOf(form)) throw new UserError('Type a name', 'name');
  if (!form.cityId) throw new UserError('Choose the city', 'city');
  const person: Person = { ...blankPerson, type, name: nameOf(form), names: form.names, phone: form.phone, cityId: form.cityId, rate: rateText(form.rate) };
  return repo.savePerson(person, 0, type === 'Workshop' ? rupees(form.advance) : 0);
}

const rateLabel: Partial<Record<PersonType, string>> = { Labourer: 'Wage per munn', Workshop: 'Rate per munn' };

interface Props { type: PersonType; form: QuickPerson; onForm: (part: Partial<QuickPerson>) => void; errorOf: (field: string) => string | undefined }

/** Name, phone, city and rate, in the same places for everyone. Used by the first-time setup and inside the pick lists. */
export default function QuickPersonFields({ type, form, onForm, errorOf }: Props) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const text = (field: 'phone' | 'rate' | 'advance') => ({ value: form[field], onText: (value: string) => onForm({ [field]: value }) });
  async function fromContacts(named: (name: string) => Names) {
    const contact = await pickContact();
    if (contact) onForm({ names: named(contact.name), phone: contact.phone });
  }
  return <>
    {type === 'Workshop' ? <>
      <NameFields label="Workshop name" value={form.names} onChange={(names) => onForm({ names })} error={errorOf('name')} autoFocus />
      {canPickContact() && <button type="button" className="btn btn-outline w-full" onClick={() => fromContacts(toNames)}><ContactRound aria-hidden="true" />{t('From contacts')}</button>}
    </> : <div className="flex items-end gap-2">
      <TextField label={t('Name')} value={form.names.en} onText={(en) => onForm({ names: { en, ur: '' } })} error={errorOf('name')} required autoFocus />
      {canPickContact() && <button type="button" className="btn btn-outline btn-icon shrink-0" aria-label={t('From contacts')} title={t('From contacts')} onClick={() => fromContacts((en) => ({ en, ur: '' }))}><ContactRound aria-hidden="true" /></button>}
    </div>}
    <TextField label={t('Phone')} type="tel" dir="ltr" placeholder="0300 1234567" {...text('phone')} error={errorOf('phone')} />
    <CityField value={form.cityId} onChange={(cityId) => onForm({ cityId })} error={errorOf('city')} />
    <div className="grid grid-cols-2 gap-3 *:only:col-span-2">
      {can('SeeRates') && <NumberField label={t(rateLabel[type] ?? 'Usual rate per munn')} {...text('rate')} />}
      {type === 'Workshop' && can('AddMoney') && <NumberField label={t('Advance given now')} {...text('advance')} />}
    </div>
  </>;
}
