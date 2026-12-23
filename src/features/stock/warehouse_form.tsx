import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { MapPin } from 'lucide-react';
import useLeave from '../../hooks/useLeave';
import { initials, rupees, typed } from '../../data/format';
import { blankWarehouse, KG_PER_MUNN, type Warehouse } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast, Toggle } from '../../ui';
import CityField from '../shared/city_field';
import { FaceField, NumberField, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import InChargeField from './in_charge_field';

export default function WarehouseForm() {
  const { t } = useLanguage();
  const leave = useLeave();
  const navigate = useNavigate();
  const { id } = useParams();
  const { warehouses, repo, base, business, settingUp } = useWorkspace();
  const existing = warehouses.find((w) => w.id === id);
  const [w, setW] = useState(existing ?? { ...blankWarehouse, cityId: business.cityId });
  const [rent, setRent] = useState(existing?.rent ? String(existing.rent) : '');
  const [opening, setOpening] = useState('');
  const set = (part: Partial<Warehouse>) => setW({ ...w, ...part });
  const form = useSave({ name: !w.name.trim() && 'Type a name', city: !w.cityId && 'Choose the city' });
  const { errorOf, save } = form;
  const locate = () => navigator.geolocation.getCurrentPosition((at) => set({ pin: `${at.coords.latitude.toFixed(6)},${at.coords.longitude.toFixed(6)}` }), () => toast.error(t('Could not find where you are.')));
  return <FormLayout title={t(existing ? 'Edit warehouse' : 'Add warehouse')} subtitle={t('Add as many as you need')} form={form} boxes={['name', 'city']} action={t('Save')} bar={{ label: t('Needed'), value: t('Name and city') }}
    onSubmit={() => save(async () => {
      const saved = await repo.saveWarehouse({ ...w, rent: rupees(rent) }, typed(opening) * KG_PER_MUNN);
      toast.success(`${w.name.trim()} · ${t('Saved')}`);
      if (settingUp) void navigate(-1);
      else leave(`/warehouses/${saved}`, '/warehouses');
    })}>
    <Panel><div className="space-y-3.5">
      <TextField label={t('Warehouse name')} placeholder={t('Main warehouse')} value={w.name} onText={(name) => set({ name })} error={errorOf('name')} required autoFocus={!existing} />
      <div className="grid items-start gap-3 tab:grid-cols-2">
        <CityField value={w.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
        <NumberField label={t('Monthly rent')} placeholder="Rs 0" value={rent} onText={setRent} />
      </div>
      <InChargeField value={w.inCharge} onChange={(inCharge) => set({ inCharge })} />
      {!existing && <NumberField label={t('Stock there now (munn)')} placeholder="0" value={opening} onText={setOpening} />}
    </div></Panel>
    <Panel title={t('Address, map pin and photo')}><div className="space-y-3.5">
      <TextField label={t('Address')} placeholder={t('Street, area, city')} value={w.address} onText={(address) => set({ address })} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-outline" onClick={locate}><MapPin aria-hidden="true" />{t(w.pin ? 'Change map pin' : 'Set map pin here')}</button>
        {w.pin && <><a className="btn btn-text text-accent" href={`https://maps.google.com/?q=${w.pin}`} target="_blank" rel="noreferrer">{t('Open map')}</a><button type="button" className="btn btn-text" onClick={() => set({ pin: '' })}>{t('Remove')}</button></>}
      </div>
      <FaceField base={base} id={w.photo} onChange={(photo) => set({ photo })} label={t('Add photo')} letters={initials(w.name)} />
      {existing && <div className="border-t border-line pt-3"><Toggle label={t('In use')} checked={w.active} onChange={(event) => set({ active: event.target.checked })} /></div>}
    </div></Panel>
  </FormLayout>;
}
