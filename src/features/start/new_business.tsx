import { useState } from 'react';
import { SaveButton, SaveError } from '../shared/basics';
import { createBusiness } from '../../auth/account';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { noNames } from '../../data/names';
import { FirstCityField } from '../shared/city_field';
import { FaceField, FormCard, TextField } from '../shared/fields';
import SetupFrame from './setup_frame';
import useFields from '../../hooks/useFields';

/** Setup step 1, with the same questions as the app. Warehouses and workshops come next (setup.tsx). */
interface NewBusinessProps {
  me: { name: string; login: string; phone: string };
  /** 'saving' until the server has everything, then 'opening'; null when it did not work. */
  onMaking: (state: 'saving' | 'opening' | null) => void;
  /** The new one is the one to open. */
  onMade: (id: string) => void;
  /** Only for one more business: back to the one that was open. */
  onBack?: () => void;
}

export default function NewBusiness({ me, onMaking, onMade, onBack }: NewBusinessProps) {
  const { t } = useLanguage();
  // The phone they log in with goes on the PDFs; Settings changes it.
  const phone = me.phone || (me.login.includes('@') ? '' : me.login);
  const [form, set] = useFields({ name: '', city: noNames, officeAddress: '' });
  const [logo, setLogo] = useState<string | null>(null);
  const saving = useSave({ name: !form.name.trim() && 'Type a name', city: !form.city.en && !form.city.ur && 'Choose the city' });
  const { errorOf, save, clear } = saving;
  return <form noValidate onInput={clear} onSubmit={(event) => {
    event.preventDefault();
    void save(async () => {
      onMaking('saving');
      try {
        onMade(await createBusiness({ ...form, phone, logoPhotoId: logo }, me));
        onMaking('opening');
      } catch (problem) {
        onMaking(null);
        throw problem;
      }
    });
  }}><SetupFrame step={1} back={onBack} top={<strong className="truncate text-figure font-extrabold">{t(onBack ? 'Create a new business' : 'Set up your business')}</strong>} title={t('Business details')}
    button={<SaveButton form={saving} className="btn btn-primary btn-large">{t('Next')}</SaveButton>}>
    <FormCard>
      <FaceField base="" id={logo} onChange={setLogo} logo beside={t('Logo')} />
      <TextField label={t('Business name')} placeholder="WoodYard" value={form.name} onText={(name) => set({ name })} error={errorOf('name')} required autoFocus />
    </FormCard>
    <FormCard>
      <FirstCityField value={form.city} onChange={(city) => set({ city })} error={errorOf('city')} />
      <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={(officeAddress) => set({ officeAddress })} />
    </FormCard>
    <SaveError form={saving} boxes={['name', 'city']} />
  </SetupFrame></form>;
}
