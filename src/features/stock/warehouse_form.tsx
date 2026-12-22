import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { LocateFixed } from 'lucide-react';
import { initials, rupees, typed } from '../../data/format';
import { KG_PER_MUNN, UserError, type Warehouse } from '../../data/model';
import { toStaff } from '../../data/read';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Select, toast, Toggle } from '../../ui';
import CityField from '../shared/city_field';
import { FaceField, NumberField, TextField } from '../shared/fields';
import FormPage from '../shared/form_page';
import { useRecords, useWorkspace } from '../workspace/workspace';

const blank: Warehouse = { id: '', name: '', city: '', address: '', stockKg: 0, inCharge: null, rent: 0, capacityKg: 0, avgCostPerMunn: 0, active: true, pin: '', photo: null };

export default function WarehouseForm() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();
  const { warehouses, repo, base } = useWorkspace();
  const existing = warehouses.find((w) => w.id === id);
  const [w, setW] = useState(existing ?? blank);
  const [rent, setRent] = useState(existing?.rent ? String(existing.rent) : '');
  const [opening, setOpening] = useState('');
  const staff = useRecords('staff', toStaff);
  const names = [...new Set([...(staff.data ?? []).filter((s) => s.role !== 'Owner').map((s) => s.name), ...(w.inCharge ? [w.inCharge] : [])])];
  const { busy, error, errorOf, save, clear } = useSave();
  const set = (part: Partial<Warehouse>) => setW({ ...w, ...part });
  return <FormPage title={t(existing ? 'Edit warehouse' : 'Add warehouse')} note="You can edit later" busy={busy} error={error} onEdit={clear} onSubmit={() => save(async () => {
    if (!w.name.trim()) throw new UserError('Type a name', 'name');
    if (!w.city) throw new UserError('Choose the city', 'city');
    const saved = await repo.saveWarehouse({ ...w, rent: rupees(rent) }, typed(opening) * KG_PER_MUNN);
    void navigate(existing ? `/warehouses/${saved}` : '/', { replace: true });
  })}>
    <FaceField base={base} id={w.photo} onChange={(photo) => set({ photo })} label={t('Add photo')} letters={initials(w.name)} />
    <TextField label={t('Warehouse name')} placeholder={t('Multan warehouse')} value={w.name} onText={(name) => set({ name })} error={errorOf('name')} required />
    <div className="grid gap-4 tab:grid-cols-2">
      <CityField value={w.city} onChange={(city) => set({ city })} error={errorOf('city')} />
      <NumberField label={t('Monthly rent')} value={rent} onText={setRent} />
      <Select label={t('In charge')} value={w.inCharge ?? ''} options={[{ value: '', label: t('None') }, ...names.map((name) => ({ value: name, label: name }))]} onChange={(event) => set({ inCharge: event.target.value || null })} />
      {!existing && <NumberField label={t('Stock there now (munn)')} value={opening} onText={setOpening} />}
    </div>
    <TextField label={t('Address')} value={w.address} onText={(address) => set({ address })} />
    <div className="flex items-end gap-2">
      <TextField label={t('Map pin')} dir="ltr" placeholder="31.5204,74.3587" value={w.pin} onText={(pin) => set({ pin })} />
      <button type="button" className="btn btn-outline btn-icon shrink-0" aria-label={t('Use where I am now')} title={t('Use where I am now')}
        onClick={() => navigator.geolocation.getCurrentPosition((at) => set({ pin: `${at.coords.latitude.toFixed(6)},${at.coords.longitude.toFixed(6)}` }), () => toast.error(t('Could not find where you are.')))}><LocateFixed aria-hidden="true" /></button>
    </div>
    {existing && <Toggle label={t('In use')} checked={w.active} onChange={(event) => set({ active: event.target.checked })} />}
  </FormPage>;
}
