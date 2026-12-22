import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { initials, rupees } from '../../data/format';
import { ratePerMunn, typeLabel, UserError, type Person, type PersonType } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Accordion, Chips, toast, Toggle } from '../../ui';
import CityField from '../shared/city_field';
import { FaceField, Group, NumberField, PhotosField, TextField } from '../shared/fields';
import FormPage from '../shared/form_page';
import { useWorkspace } from '../workspace/workspace';

const types: PersonType[] = ['Buyer', 'Labourer', 'TruckOwner', 'Driver', 'Other'];
const openings = ['None', 'They owe me', 'I owe them'] as const;
const blank: Person = {
  id: '', name: '', type: 'Buyer', extraTypes: [], city: '', area: '', phone: '', phone2: '', fatherName: '', rate: null, cnic: '', whatsapp: true, photo: null,
  cnicPhoto: null, note: '', balance: 0, advanceGiven: 0, advanceUsed: 0, wagesEarned: 0, wagesSettled: 0, sold: 0, received: 0,
};

/** Add or edit a person or a workshop. The main questions come first; the rest is under "More details". */
export default function PersonForm({ workshop = false }: { workshop?: boolean }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params] = useSearchParams();
  const { byId, repo, can, base, business } = useWorkspace();
  const existing = id ? byId.get(id) : undefined;
  const isWorkshop = workshop || existing?.type === 'Workshop';
  const preset = params.get('type') as PersonType | null;
  const [p, setP] = useState<Person>(existing ?? { ...blank, city: business.city });
  const [chosen, setChosen] = useState<PersonType[]>(existing ? [existing.type, ...existing.extraTypes] : isWorkshop ? ['Workshop'] : preset && types.includes(preset) ? [preset] : []);
  const [rate, setRate] = useState(String(ratePerMunn(existing) ?? ''));
  const [advance, setAdvance] = useState('');
  const [opening, setOpening] = useState<(typeof openings)[number]>('None');
  const [openingAmount, setOpeningAmount] = useState('');
  const { busy, error, errorOf, save, clear } = useSave();
  const set = (part: Partial<Person>) => setP({ ...p, ...part });
  const text = (field: 'name' | 'phone' | 'phone2' | 'fatherName' | 'cnic' | 'area' | 'note') => ({ value: p[field], onText: (value: string) => set({ [field]: value }) });

  const submit = () => save(async () => {
    if (!p.name.trim()) throw new UserError('Type a name', 'name');
    const [type, ...extraTypes] = chosen;
    if (!type) throw new UserError('Choose at least one', 'types');
    if (!p.city) throw new UserError('Choose the city', 'city');
    const amount = opening === 'None' ? 0 : rupees(openingAmount) * (opening === 'They owe me' ? 1 : -1);
    const saved = await repo.savePerson({ ...p, type, extraTypes, rate: rate.trim() ? `Rs ${rupees(rate)} per munn` : ratePerMunn(p) !== null ? null : p.rate },
      type === 'Workshop' || type === 'Buyer' ? amount : -amount, isWorkshop && !existing ? rupees(advance) : 0);
    toast.success(`${p.name.trim()} · ${t('Saved')}`);
    void navigate(`/${type === 'Workshop' ? 'workshops' : 'people'}/${saved}`, { replace: true });
  });

  const noun = isWorkshop ? 'workshop' : preset === 'Labourer' ? 'labourer' : 'person';
  return <FormPage title={t(`${existing ? 'Edit' : 'Add'} ${noun}`)} note="You can edit later" busy={busy} error={error} onEdit={clear} onSubmit={submit}>
    <FaceField base={base} id={p.photo} onChange={(photo) => set({ photo })} label={t('Add photo')} letters={initials(p.name)} />
    <div className="grid gap-4 tab:grid-cols-2">
      <TextField label={t('Name')} {...text('name')} error={errorOf('name')} required autoFocus={!existing} />
      <TextField label={t('Phone')} type="tel" dir="ltr" placeholder="0300 1234567" {...text('phone')} error={errorOf('phone')} />
    </div>
    {!isWorkshop && <Group label={t('Type (choose one or more)')} error={errorOf('types')}>
      <Chips wrap label={t('Type')} options={types.map((k) => [k, t(typeLabel[k])] as const)} value={chosen} onChange={(k) => setChosen(chosen.includes(k) ? chosen.filter((x) => x !== k) : [...chosen, k])} />
    </Group>}
    <div className="grid gap-4 tab:grid-cols-2">
      <CityField value={p.city} onChange={(city) => set({ city })} error={errorOf('city')} />
      {(isWorkshop || chosen.includes('Labourer') || chosen.includes('Buyer')) && can('SeeRates') && <NumberField label={t(chosen.includes('Labourer') ? 'Wage per munn' : 'Usual rate per munn')} value={rate} onText={setRate} />}
      {isWorkshop && !existing && can('AddMoney') && <NumberField label={t('Advance given now')} value={advance} onText={setAdvance} error={errorOf('advanceNow')} />}
    </div>
    <Toggle label={t('Same number on WhatsApp')} checked={p.whatsapp} onChange={(event) => set({ whatsapp: event.target.checked })} />
    <Accordion items={[{ id: 'more', title: t('More details (optional)'), content: <div className="space-y-4">
      <div className="grid gap-4 tab:grid-cols-2">
        <TextField label={t(isWorkshop ? 'Owner name' : "Father's name")} {...text('fatherName')} />
        <TextField label={t('Second phone')} type="tel" dir="ltr" {...text('phone2')} />
        <TextField label={t(isWorkshop ? 'Workshop address' : 'Address')} placeholder={t('Street, market or area')} {...text('area')} />
        <NumberField label={t('CNIC')} placeholder="35202-XXXXXXX-X" {...text('cnic')} />
      </div>
      <PhotosField label={t('CNIC photo')} ids={p.cnicPhoto ? [p.cnicPhoto] : []} onChange={(ids) => set({ cnicPhoto: ids.at(-1) ?? null })} />
      {!existing && <Group label={t('Balance before using the app')}>
        <Chips wrap label={t('Balance before using the app')} options={openings.map((o) => [o, t(o)] as const)} value={opening} onChange={setOpening} />
        {opening !== 'None' && <NumberField label={t('How much')} value={openingAmount} onText={setOpeningAmount} />}
      </Group>}
      <TextField label={t('Note')} {...text('note')} />
    </div> }]} />
  </FormPage>;
}
