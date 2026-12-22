import { useState } from 'react';
import { createBusiness } from '../../auth/account';
import { initials } from '../../data/format';
import { UserError } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { FaceField, TextField } from '../shared/fields';
import SetupTitle from '../home/setup_title';
import { Notice, Panel } from '../shared/parts';

/** Setup step 1, with the same questions as the app. Labourers, warehouses and workshops come next (home/setup.tsx). */
export default function NewBusiness({ me }: { me: { name: string; login: string } }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: '', city: '', officeAddress: '' });
  const [logo, setLogo] = useState<string | null>(null);
  const set = (field: keyof typeof form) => (text: string) => setForm({ ...form, [field]: text });
  const { busy, error, errorOf, save, clear } = useSave();
  return <form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => {
    event.preventDefault();
    void save(async () => {
      if (!form.name.trim()) throw new UserError('Type a name', 'name');
      if (!form.city.trim()) throw new UserError('Choose the city', 'city');
      await createBusiness({ ...form, logoPhotoId: logo }, me);
    });
  }}>
    <SetupTitle step={1} title="Your business" hint="This shows on the app and on every PDF." />
    <Panel>
      <div className="space-y-4">
        <FaceField base="" id={logo} onChange={setLogo} label={t('Add logo')} letters={initials(form.name)} />
        <TextField label={t('Business name')} value={form.name} onText={set('name')} error={errorOf('name')} required />
        <TextField label={t('Phone')} type="tel" dir="ltr" value={form.phone} onText={set('phone')} />
        <TextField label={t('City')} value={form.city} onText={set('city')} error={errorOf('city')} required />
        <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={set('officeAddress')} />
        {error && !errorOf('name') && !errorOf('city') && <Notice tone="bad">{error}</Notice>}
        <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>{t('Next')}</button>
      </div>
    </Panel>
  </form>;
}
