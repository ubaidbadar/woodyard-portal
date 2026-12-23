import { useState } from 'react';
import { createBusiness } from '../../auth/account';
import { initials } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { noNames } from '../../data/names';
import { FirstCityField } from '../shared/city_field';
import { FaceField, TextField } from '../shared/fields';
import AuthFrame from '../auth/auth_frame';
import { Notice } from '../shared/parts';
import LogOutButton from '../shared/log_out_button';
import SetupSteps from './setup_steps';

/** Setup step 1, with the same questions as the app. Labourers, warehouses and workshops come next (setup.tsx). */
interface NewBusinessProps {
  me: { name: string; login: string };
  /** 'saving' until the server has everything, then 'opening'; null when it did not work. */
  onMaking: (state: 'saving' | 'opening' | null) => void;
}

export default function NewBusiness({ me, onMaking }: NewBusinessProps) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: me.login.includes('@') ? '' : me.login, city: noNames, officeAddress: '' });
  const [logo, setLogo] = useState<string | null>(null);
  const set = (field: 'name' | 'phone' | 'officeAddress') => (text: string) => setForm({ ...form, [field]: text });
  const { busy, error, errorOf, save, clear } = useSave({ name: !form.name.trim() && 'Type a name', city: !form.city.en && !form.city.ur && 'Choose the city' });
  return <AuthFrame title={t('Your business')} hint={t('This shows on the app and on every PDF.')} action={<LogOutButton />}><form noValidate onInput={clear} className="auth-form" onSubmit={(event) => {
    event.preventDefault();
    void save(async () => {
      onMaking('saving');
      try {
        await createBusiness({ ...form, logoPhotoId: logo }, me);
        onMaking('opening');
      } catch (problem) {
        onMaking(null);
        throw problem;
      }
    });
  }}>
    <SetupSteps step={1} />
    <FaceField base="" id={logo} onChange={setLogo} label={t('Add logo')} letters={initials(form.name)} />
    <TextField label={t('Business name')} value={form.name} onText={set('name')} error={errorOf('name')} required autoFocus />
    <div className="grid grid-cols-2 items-start gap-3">
      <TextField label={t('Phone')} type="tel" dir="ltr" value={form.phone} onText={set('phone')} />
      <FirstCityField value={form.city} onChange={(city) => setForm({ ...form, city })} error={errorOf('city')} />
    </div>
    <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={set('officeAddress')} />
    {error && !errorOf('name') && !errorOf('city') && <Notice tone="bad">{error}</Notice>}
    <button className="btn btn-primary btn-large" disabled={busy} aria-busy={busy}>{t('Next')}</button>
  </form></AuthFrame>;
}
