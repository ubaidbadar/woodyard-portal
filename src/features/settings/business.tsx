import { initials } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import { FaceField, PhoneField, TextField } from '../shared/fields';
import { Panel, SaveButton, SaveError } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';
import useFields from '../../hooks/useFields';

/** Name, phone, address and logo; also what shows on every PDF. */
export default function BusinessSettings() {
  const { t } = useLanguage();
  const { business, base, repo } = useWorkspace();
  const [form, set] = useFields({ name: business.name, phone: business.phone, officeAddress: business.officeAddress, logoPhotoId: business.logoPhotoId });
  const saving = useSave({ name: !form.name.trim() && 'Type a name' });
  const { errorOf, save, clear } = saving;
  return <SettingsFrame title={t('Business details')} subtitle={t('These show on your PDFs too')}>
    <Panel>
      <form noValidate onInput={clear} className="space-y-3.5" onSubmit={(event) => { event.preventDefault(); void save(() => repo.saveBusiness({ ...form, name: form.name.trim() }), () => toast.success(t('Saved'))); }}>
        <FaceField base={base} id={form.logoPhotoId} onChange={(logoPhotoId) => set({ logoPhotoId })} label={t('Change logo')} letters={initials(form.name)} />
        <div className="grid gap-3.5">
          <TextField label={t('Business name')} value={form.name} onText={(name) => set({ name })} error={errorOf('name')} required />
          <PhoneField value={form.phone} onText={(phone) => set({ phone })} />
        </div>
        <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={(officeAddress) => set({ officeAddress })} />
        <SaveError form={saving} boxes={['name']} />
        <div className="flex justify-end"><SaveButton form={saving} className="btn btn-primary w-full">{t('Save')}</SaveButton></div>
      </form>
    </Panel>
  </SettingsFrame>;
}
