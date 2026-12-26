import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import useLeave from '../../hooks/useLeave';
import { rupees, typed } from '../../data/format';
import { blankWarehouse, KG_PER_MUNN, type Warehouse } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import CityField from '../shared/city_field';
import { FaceField, FormCard, MoneyField, NumberField, SwitchRow, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { useWorkspace } from '../workspace/workspace';
import InChargeField from './in_charge_field';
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
  return <FormLayout title={t(existing ? 'Edit warehouse' : 'Add warehouse')} form={form} boxes={['name', 'city']} action={t('Save')} note={t(existing ? 'You can edit later' : 'Add as many as you need')}
    onSubmit={() => save(async () => {
      const saved = await repo.saveWarehouse({ ...w, rent: rupees(rent) }, typed(opening) * KG_PER_MUNN);
      toast.success(`${w.name.trim()} · ${t('Saved')}`);
      if (settingUp) void navigate(-1);
      else leave(`/warehouses/${saved}`, '/warehouses');
    })}>
    <FormCard>
      <FaceField base={base} id={w.photo} onChange={(photo) => set({ photo })} beside={t('Warehouse photo')} />
      <TextField label={t('Warehouse name')} placeholder={t('Main warehouse')} value={w.name} onText={(name) => set({ name })} error={errorOf('name')} required autoFocus={!existing} />
    </FormCard>
    <FormCard>
      <div className="grid grid-cols-2 items-start gap-2.5">
        <CityField value={w.cityId} onChange={(cityId) => set({ cityId })} error={errorOf('city')} />
        <InChargeField value={w.inCharge} onChange={(inCharge) => set({ inCharge })} />
      </div>
      <TextField label={t('Address')} placeholder={t('Area, road, landmark')} value={w.address} onText={(address) => set({ address })} />
    </FormCard>
    <FormCard>
      <div className="grid grid-cols-2 items-start gap-2.5 *:only:col-span-2">
        <MoneyField label={t('Monthly rent')} value={rent} onText={setRent} />
        {!existing && <NumberField label={t('Opening stock')} rightElement={<span className="text-muted">{t('munn')}</span>} className="pe-16!" value={opening} onText={setOpening} />}
      </div>
      <SwitchRow label={t('Active')} checked={w.active} onChange={(event) => set({ active: event.target.checked })} />
    </FormCard>
  </FormLayout>;
}
