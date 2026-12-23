import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { initials, rateText, rupees } from '../../data/format';
import { blankPerson, ratePerMunn, typeLabel, type Person, type PersonType } from '../../data/model';
import { shown } from '../../data/names';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Checkbox, Chips, toast } from '../../ui';
import CityField from '../shared/city_field';
import NameFields from '../shared/name_fields';
import { FaceField, Group, NumberField, PhotosField, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';

const types: PersonType[] = ['Buyer', 'Labourer', 'TruckOwner', 'Driver', 'Other'];
const openings = ['None', 'They owe me', 'I owe them'] as const;

/** Add or edit a person or a workshop. The main questions come first, the optional ones after them. */
export default function PersonForm({ workshop = false }: { workshop?: boolean }) {
  const { t, urdu } = useLanguage();
  const leave = useLeave();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params] = useSearchParams();
  const { byId, repo, can, base, business, settingUp } = useWorkspace();
  const existing = id ? byId.get(id) : undefined;
  const isWorkshop = workshop || existing?.type === 'Workshop';
  const preset = params.get('type') as PersonType | null;
  const [p, setP] = useState<Person>(existing ?? { ...blankPerson, cityId: business.cityId });
  const [chosen, setChosen] = useState<PersonType[]>(existing ? [existing.type, ...existing.extraTypes] : isWorkshop ? ['Workshop'] : preset && types.includes(preset) ? [preset] : []);
  const [rate, setRate] = useState(String(ratePerMunn(existing) ?? ''));
  const [advance, setAdvance] = useState('');
  const [opening, setOpening] = useState<(typeof openings)[number]>('None');
  const [openingAmount, setOpeningAmount] = useState('');
  const set = (part: Partial<Person>) => setP({ ...p, ...part });
  const text = (field: 'phone' | 'phone2' | 'fatherName' | 'cnic' | 'area' | 'note') => ({ value: p[field], onText: (value: string) => set({ [field]: value }) });

  const typedName = (p.names.en || p.names.ur).trim();
  const [type, ...extraTypes] = chosen;
  const form = useSave({ name: !typedName && 'Type a name', types: !type && 'Choose at least one', city: !p.cityId && 'Choose the city', opening: opening !== 'None' && rupees(openingAmount) <= 0 && 'Type how much.' });
  const { errorOf, save } = form;
  const submit = () => save(async () => {
    const amount = opening === 'None' ? 0 : rupees(openingAmount) * (opening === 'They owe me' ? 1 : -1);
    const saved = await repo.savePerson({ ...p, type: type!, extraTypes, rate: rateText(rate) ?? (ratePerMunn(p) !== null ? null : p.rate) },
      type === 'Workshop' || type === 'Buyer' ? amount : -amount, isWorkshop && !existing ? rupees(advance) : 0);
    toast.success(`${shown(p.names, urdu).trim()} · ${t('Saved')}`);
    if (settingUp) void navigate(-1);
    else leave(`/${type === 'Workshop' ? 'workshops' : 'people'}/${saved}`);
  });

  const noun = isWorkshop ? 'workshop' : preset === 'Labourer' ? 'labourer' : 'person';
  const asksRate = can('SeeRates') && (isWorkshop || chosen.includes('Labourer') || chosen.includes('Buyer'));
  const asksAdvance = isWorkshop && !existing && can('AddMoney');
  return <FormLayout title={t(`${existing ? 'Edit' : 'Add'} ${noun}`)} subtitle={t('You can edit later')} form={form} boxes={['name', 'phone', 'types', 'city', 'opening', 'advanceNow']} onSubmit={submit} action={t(`Save ${noun}`)}
    bar={{ label: t('Needed'), value: t(isWorkshop ? 'Name and city' : 'Name, type and city') }}>
    <Panel><div className="space-y-3.5">
      <FaceField base={base} id={p.photo} onChange={(photo) => set({ photo })} label={t('Add photo')} letters={initials(shown(p.names, urdu))} />
      {isWorkshop && <NameFields label="Workshop name" value={p.names} onChange={(names) => set({ names })} error={errorOf('name')} autoFocus={!existing} />}
      <div className="grid items-start gap-3 tab:grid-cols-2">
        {!isWorkshop && <TextField label={t('Name')} placeholder={t('Full name')} value={p.names.en} onText={(en) => set({ names: { en, ur: '' } })} error={errorOf('name')} required autoFocus={!existing} />}
        <TextField label={t('Phone')} type="tel" dir="ltr" placeholder="0300 1234567" {...text('phone')} error={errorOf('phone')} />
      </div>
      <Checkbox label={t('Same number on WhatsApp')} checked={p.whatsapp} onChange={(event) => set({ whatsapp: event.target.checked })} />
      {!isWorkshop && <Group label={t('Type (choose one or more)')} error={errorOf('types')}>
        <Chips label={t('Type')} options={types.map((k) => [k, t(typeLabel[k])] as const)} value={chosen} onChange={(k) => setChosen(chosen.includes(k) ? chosen.filter((x) => x !== k) : [...chosen, k])} />
      </Group>}
      <CityField value={p.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
      {(asksRate || asksAdvance) && <div className="grid items-start gap-3 tab:grid-cols-2">
        {asksRate && <NumberField label={t(chosen.includes('Labourer') ? 'Wage per munn' : 'Usual rate per munn')} placeholder="Rs 0" value={rate} onText={setRate} />}
        {asksAdvance && <NumberField label={t('Advance given now')} placeholder="Rs 0" value={advance} onText={setAdvance} error={errorOf('advanceNow')} />}
      </div>}
    </div></Panel>
    <Panel title={t('More details (optional)')}><div className="space-y-3.5">
      <div className="grid items-start gap-3 tab:grid-cols-2">
        <TextField label={t(isWorkshop ? 'Owner name' : "Father's name")} {...text('fatherName')} />
        <TextField label={t('Second phone')} type="tel" dir="ltr" {...text('phone2')} />
        <TextField label={t(isWorkshop ? 'Workshop address' : 'Address')} placeholder={t('Street, market or area')} {...text('area')} />
        <TextField inputMode="numeric" dir="ltr" autoComplete="off" label={t('CNIC')} placeholder="35202-XXXXXXX-X" {...text('cnic')} />
      </div>
      {!existing && <Group label={t('Balance before using the app')}>
        <Chips label={t('Balance before using the app')} options={openings.map((o) => [o, t(o)] as const)} value={opening} onChange={setOpening} />
        {opening !== 'None' && <div className="pt-1 tab:w-1/2"><NumberField label={t('How much')} placeholder="Rs 0" value={openingAmount} onText={setOpeningAmount} error={errorOf('opening')} /></div>}
      </Group>}
      <TextField label={t('Note')} {...text('note')} />
      <PhotosField label={t('CNIC photo')} ids={p.cnicPhoto ? [p.cnicPhoto] : []} onChange={(ids) => set({ cnicPhoto: ids.at(-1) ?? null })} />
    </div></Panel>
  </FormLayout>;
}
