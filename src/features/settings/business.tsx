import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import { FaceField, PhoneField, TextField } from '../shared/fields';
import FormLayout from '../shared/form_layout';
import { useWorkspace } from '../workspace/workspace';
import useFields from '../../hooks/useFields';

/** Name, phone, address and logo; also what shows on every PDF. */
export default function BusinessSettings() {
  const { t } = useLanguage();
  const { business, base, repo } = useWorkspace();
  const [form, set] = useFields({ name: business.name, phone: business.phone, officeAddress: business.officeAddress, logoPhotoId: business.logoPhotoId });
  const saving = useSave({ name: !form.name.trim() && 'Type a name' });
  const { errorOf, save } = saving;
  return <FormLayout title={t('Business details')} back="/settings" form={saving} boxes={['name']} action={t('Save')}
    onSubmit={() => void save(() => repo.saveBusiness({ ...form, name: form.name.trim() }), () => toast.success(t('Saved')))}>
    <FaceField base={base} id={form.logoPhotoId} onChange={(logoPhotoId) => set({ logoPhotoId })} logo />
    <TextField label={t('Business name')} value={form.name} onText={(name) => set({ name })} error={errorOf('name')} required />
    <PhoneField value={form.phone} onText={(phone) => set({ phone })} />
    <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={(officeAddress) => set({ officeAddress })} />
  </FormLayout>;
}
