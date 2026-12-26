import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { MapPin } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { rupees, typed } from '../../data/format';
import { blankWarehouse, KG_PER_MUNN, type Warehouse } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import CityField from '../shared/city_field';
import { FaceField, MoneyField, NumberField, SwitchRow, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { useWorkspace } from '../workspace/workspace';
import InChargeField from './in_charge_field';
import MoreDetails from './more_details';
import useFields from '../../hooks/useFields';

export default function WarehouseForm() {
  const { t } = useLanguage();
  const leave = useLeave();
  const navigate = useNavigate();
  const { id } = useParams();
  const { warehouses, repo, base, business, settingUp } = useWorkspace();
  const existing = warehouses.find((w) => w.id === id);
  const [w, set] = useFields<Warehouse>(existing ?? { ...blankWarehouse, cityId: business.cityId });
  const [rent, setRent] = useState(existing?.rent ? String(existing.rent) : '');
  const [opening, setOpening] = useState('');
  const form = useSave({ name: !w.name.trim() && 'Type a name', city: !w.cityId && 'Choose the city' });
  const { errorOf, save } = form;
  const locate = () => navigator.geolocation.getCurrentPosition((at) => set({ pin: `${at.coords.latitude.toFixed(6)},${at.coords.longitude.toFixed(6)}` }), () => toast.error(t('Could not find where you are.')));
  return <FormLayout title={t(existing ? 'Edit warehouse' : 'Add warehouse')} form={form} boxes={['name', 'city']} action={t('Save')} note={t(existing ? 'You can edit later' : 'Add as many as you need')}
    onSubmit={() => save(async () => {
      const saved = await repo.saveWarehouse({ ...w, rent: rupees(rent) }, typed(opening) * KG_PER_MUNN);
      toast.success(`${w.name.trim()} · ${t('Saved')}`);
      if (settingUp) void navigate(-1);
      else leave(`/warehouses/${saved}`, '/warehouses');
    })}>
    <FaceField base={base} id={w.photo} onChange={(photo) => set({ photo })} />
    <TextField label={t('Warehouse name')} placeholder={t('Main warehouse')} value={w.name} onText={(name) => set({ name })} error={errorOf('name')} required autoFocus={!existing} />
    <div className="grid grid-cols-2 items-start gap-2.5">
      <CityField value={w.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
      <MoneyField label={t('Monthly rent')} value={rent} onText={setRent} />
    </div>
    <InChargeField value={w.inCharge} onChange={(inCharge) => set({ inCharge })} />
    {!existing && <NumberField label={t('Opening stock')} rightElement={<span className="text-muted">{t('munn')}</span>} className="pe-16!" value={opening} onText={setOpening} />}
    <MoreDetails title={t('Address and map pin')} open={Boolean(existing && (existing.address || existing.pin))}>
      <TextField label={t('Address')} placeholder={t('Area, road, landmark')} value={w.address} onText={(address) => set({ address })} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-outline" onClick={locate}><MapPin aria-hidden="true" />{t(w.pin ? 'Change map pin' : 'Set map pin here')}</button>
        {w.pin && <><a className="btn btn-text text-accent" href={`https://maps.google.com/?q=${w.pin}`} target="_blank" rel="noreferrer">{t('Open map')}</a><button type="button" className="btn btn-text" onClick={() => set({ pin: '' })}>{t('Remove')}</button></>}
      </div>
    </MoreDetails>
    <SwitchRow label={t('Active')} checked={w.active} onChange={(event) => set({ active: event.target.checked })} />
  </FormLayout>;
}
