import { useState } from 'react';
import { initials } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { toast } from '../../ui';
import { FaceField, TextField } from '../shared/fields';
import { Notice, Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

/** Name, phone, address and logo; also what shows on every PDF. */
export default function BusinessSettings({ list }: { list?: boolean }) {
  const { t } = useLanguage();
  const { business, base, repo } = useWorkspace();
  const [form, setForm] = useState({ name: business.name, phone: business.phone, officeAddress: business.officeAddress, logoPhotoId: business.logoPhotoId });
  const { busy, error, errorOf, save, clear } = useSave({ name: !form.name.trim() && 'Type a name' });
  return <SettingsFrame title={t('Business details')} subtitle={t('These show on your PDFs too')} list={list}>
    <Panel>
      <form noValidate onInput={clear} className="space-y-3.5" onSubmit={(event) => { event.preventDefault(); void save(() => repo.saveBusiness({ ...form, name: form.name.trim() }), () => toast.success(t('Saved'))); }}>
        <FaceField base={base} id={form.logoPhotoId} onChange={(logoPhotoId) => setForm({ ...form, logoPhotoId })} label={t('Change logo')} letters={initials(form.name)} />
        <div className="grid gap-3.5 tab:grid-cols-2">
          <TextField label={t('Business name')} value={form.name} onText={(name) => setForm({ ...form, name })} error={errorOf('name')} required />
          <TextField label={t('Phone')} type="tel" dir="ltr" value={form.phone} onText={(phone) => setForm({ ...form, phone })} />
        </div>
        <TextField label={t('Office address')} placeholder={t('Street, area, city')} value={form.officeAddress} onText={(officeAddress) => setForm({ ...form, officeAddress })} />
        {error && !errorOf('name') && <Notice tone="bad">{error}</Notice>}
        <div className="flex justify-end"><button className="btn btn-primary max-tab:w-full tab:min-w-32" disabled={busy} aria-busy={busy}>{t('Save')}</button></div>
      </form>
    </Panel>
  </SettingsFrame>;
}
