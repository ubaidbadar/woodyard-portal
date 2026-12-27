import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ChevronRight } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { rateText, rupees } from '../../data/format';
import { blankPerson, ratePerMunn, typeLabel, type Person, type PersonType } from '../../data/model';
import { anyName, shown } from '../../data/names';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal, SegmentedControl, toast } from '../../ui';
import CityField from '../shared/city_field';
import NameFields from '../shared/name_fields';
import { FaceField, FormCard, Group, MoneyField, NumberField, PhoneField, PhotosField, SwitchRow, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { RowText } from '../shared/parts';
import { isCollector, usePeople, useWorkspace } from '../workspace/workspace';
import { flip } from '../../utils/flip';
import useFields from '../../hooks/useFields';

const types: PersonType[] = ['Buyer', 'Labourer', 'TruckOwner', 'Driver', 'Partner', 'Other'];
const roles = [['Collect', 'Collects sawdust'], ['Supply', 'Sells to buyers']] as const;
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
  const partners = usePeople(isCollector);
  const isWorkshop = workshop || existing?.type === 'Workshop';
  const preset = params.get('type') as PersonType | null;
  const [p, set] = useFields<Person>(existing ?? { ...blankPerson, cityId: business.cityId });
  const [chosen, setChosen] = useState<PersonType[]>(existing ? [existing.type, ...existing.extraTypes] : isWorkshop ? ['Workshop'] : preset && types.includes(preset) ? [preset] : []);
  const [rate, setRate] = useState(String(ratePerMunn(existing) ?? ''));
  const [advance, setAdvance] = useState('');
  const [opening, setOpening] = useState<(typeof openings)[number]>('None');
  const [openingAmount, setOpeningAmount] = useState('');
  const [share, setShare] = useState(String(p.sharePercent));
  const percent = rupees(share);

  const typedName = anyName(p.names);
  const [type, ...extraTypes] = chosen;
  const form = useSave({ name: !typedName && 'Type a name', types: !type && 'Choose at least one', city: !p.cityId && 'Choose the city', share: type === 'Partner' && (percent < 1 || percent > 100) && 'Type 1 to 100', opening: opening !== 'None' && rupees(openingAmount) <= 0 && 'Type how much.' });
  const { errorOf, save } = form;
  const submit = () => save(async () => {
    const amount = opening === 'None' ? 0 : rupees(openingAmount) * (opening === 'They owe me' ? 1 : -1);
    const saved = await repo.savePerson({ ...p, sharePercent: percent, type: type!, extraTypes, rate: rateText(rate) ?? (ratePerMunn(p) !== null ? null : p.rate) },
      type === 'Workshop' || type === 'Buyer' ? amount : -amount, isWorkshop && !existing ? rupees(advance) : 0);
    toast.success(`${shown(p.names, urdu).trim()} · ${t('Saved')}`);
    if (settingUp) void navigate(-1);
    else leave(`/${type === 'Workshop' ? 'workshops' : 'people'}/${saved}`);
  });

  const noun = isWorkshop ? 'workshop' : preset === 'Labourer' ? 'labourer' : 'person';
  const address = <TextField label={t(isWorkshop ? 'Workshop address' : 'Address')} placeholder={isWorkshop ? t('Street, market or area') : undefined} value={p.area} onText={(area) => set({ area })} />;
  const secondPhone = <PhoneField label={t('Second phone')} value={p.phone2} onText={(phone2) => set({ phone2 })} />;
  const rated = can('SeeRates');
  const role = isWorkshop ? 'Usual rate per munn' : chosen.includes('Labourer') ? 'Wage per munn' : 'Usual rate per munn';
  // A buyer's own price is asked up front, like a workshop's; Send truck fills it in.
  const buyerRate = !isWorkshop && chosen.includes('Buyer') && !chosen.includes('Labourer');
  const rateBox = rated && <MoneyField label={t(role)} placeholder={isWorkshop || buyerRate ? t('Optional') : undefined} value={rate} onText={setRate} />;
  const mayAdvance = !existing && can('AddMoney');
  const profit = t('Profit of this workshop');
  const whose = [...partners.map((one) => [one.id, `${one.sharePercent}% ${t('with')} ${one.name}`] as const), ['', t('Only mine')] as const];
  const mine = (partnerId: string) => set({ partnerId: partnerId || null });
  return <FormLayout title={t(`${existing ? 'Edit' : 'Add'} ${noun}`)} form={form} boxes={['name', 'phone', 'types', 'share', 'city', 'advanceNow']} onSubmit={submit} action={t('Save')} note={t('You can edit later')}>
    <FormCard>
      <FaceField base={base} id={p.photo} onChange={(photo) => set({ photo })} beside={t(isWorkshop ? 'Workshop photo' : 'Photo')} />
      {isWorkshop ? <NameFields inRow label="Name" value={p.names} onChange={(names) => set({ names })} error={errorOf('name')} autoFocus={!existing} />
        : <TextField label={t('Name')} value={p.names.en} onText={(en) => set({ names: { en, ur: '' } })} error={errorOf('name')} required autoFocus={!existing} />}
    </FormCard>
    <FormCard>
      <div className="grid grid-cols-2 items-start gap-2.5">
        <PhoneField value={p.phone} onText={(phone) => set({ phone })} error={errorOf('phone')} />
        <CityField value={p.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
      </div>
      <SwitchRow label={t('Same number on WhatsApp')} checked={p.whatsapp} onChange={(event) => set({ whatsapp: event.target.checked })} />
    </FormCard>
    {(!isWorkshop || rated || mayAdvance || partners.length > 0) && <FormCard>
      {isWorkshop ? <>
        {rateBox}
        {mayAdvance && <MoneyField label={t('Advance given now')} placeholder={t('Optional')} value={advance} onText={setAdvance} error={errorOf('advanceNow')} />}
        {partners.length > 0 && <Group label={profit}>{/* Tabs hold two; more partners than one need the room of chips. */}
          {whose.length > 2 ? <Chips label={profit} options={whose} value={p.partnerId ?? ''} onChange={mine} /> : <SegmentedControl aria-label={profit} options={whose} value={p.partnerId ?? ''} onChange={mine} />}
        </Group>}
      </> : <Group label={t('Type (choose one or more)')} error={errorOf('types')}>
        <Chips label={t('Type')} options={types.map((k) => [k, t(typeLabel[k])] as const)} value={chosen} onChange={(k) => setChosen(k === 'Partner' ? (chosen.includes(k) ? [] : [k]) : flip(chosen.filter((one) => one !== 'Partner'), k))} />
      </Group>}
      {buyerRate && rateBox}
      {chosen.includes('Partner') && <>
        <Group label={t('What he does')}>
          <SegmentedControl aria-label={t('What he does')} options={roles.map(([role, words]) => [role, t(words)] as const)} value={p.partnerRole ?? 'Collect'} onChange={(partnerRole) => set({ partnerRole })} />
        </Group>
        <NumberField label={t('His share of the profit')} inputMode="numeric" rightElement={<span aria-hidden="true" className="text-muted">%</span>} value={share} onText={setShare}
          hint={percent >= 1 && percent <= 100 ? `${t('You keep')} ${100 - percent}%` : undefined} error={errorOf('share')} />
      </>}
    </FormCard>}
    <Modal title={t('More details')} footer={(close) => <button type="button" className="btn btn-primary btn-large" onClick={close}>{t('Done')}</button>}
      component={({ open }) => <button type="button" className="flex min-h-13 w-full cursor-pointer items-center gap-2 rounded-card bg-surface p-4 text-start shadow-card" onClick={open}>
        <RowText title={t('More details (optional)')} detail={t(isWorkshop ? 'Owner name, address, photos, note' : buyerRate ? 'CNIC, address, balance' : 'CNIC, address, rate, balance')} /><ChevronRight aria-hidden="true" className="flip text-muted" />
      </button>}><div className="space-y-3.5">
      <TextField label={t(isWorkshop ? 'Owner name' : "Father's name")} value={p.fatherName} onText={(fatherName) => set({ fatherName })} />
      {isWorkshop && address}
      <TextField inputMode="numeric" dir="ltr" autoComplete="off" label={t('CNIC')} placeholder="35202-XXXXXXX-X" value={p.cnic} onText={(cnic) => set({ cnic })} />
      <PhotosField label={t('CNIC photo')} ids={p.cnicPhoto ? [p.cnicPhoto] : []} onChange={(ids) => set({ cnicPhoto: ids.at(-1) ?? null })} />
      {isWorkshop ? secondPhone : <>{address}<div className="grid grid-cols-2 items-start gap-2.5 *:only:col-span-2">{!buyerRate && rateBox}{secondPhone}</div></>}
      {!existing && <Group label={t('Balance before using the app')}>
        <SegmentedControl aria-label={t('Balance before using the app')} options={openings.map((o) => [o, t(o)] as const)} value={opening} onChange={setOpening} />
        {opening !== 'None' && <div className="pt-1"><MoneyField label={t('How much')} value={openingAmount} onText={setOpeningAmount} error={errorOf('opening')} /></div>}
      </Group>}
      <TextField label={t('Note')} value={p.note} onText={(note) => set({ note })} />
    </div></Modal>
  </FormLayout>;
}
