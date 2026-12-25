import { useState } from 'react';
import { Phone } from 'lucide-react';
import type { User } from 'firebase/auth';
import { addPhone } from '../../auth/account';
import { phoneMistake } from '../../auth/login_id';
import { initials } from '../../data/format';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Avatar } from '../../ui';
import { PhoneField, RowText, SaveButton, SaveError } from '../shared/basics';
import LogOutButton from '../shared/log_out_button';
import AuthFrame from './auth_frame';

/** After signing up with Google, which gave the name and the email: only the phone number is missing. */
export default function AddPhone({ user }: { user: User }) {
  const { t } = useLanguage();
  const [phone, setPhone] = useState('');
  const saving = useSave({ phone: phoneMistake(phone) });
  const { errorOf, save, clear } = saving;
  return <AuthFrame title={t('Your phone number')} hint={t('You signed up with Google, so we only need your phone number.')} action={<LogOutButton />}>
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(() => addPhone(phone)); }}>
      <GoogleAccount user={user} />
      <PhoneField label={t('Phone number')} icon={Phone} inputMode="tel" autoComplete="tel" value={phone} onText={setPhone} error={errorOf('phone')} />
      <SaveError form={saving} boxes={['phone']} />
      <SaveButton form={saving} className="btn btn-primary btn-large">{t('Continue')}</SaveButton>
    </form>
  </AuthFrame>;
}

/** The Google account as Google shows it: the person's picture, name and email, and the "G". */
function GoogleAccount({ user }: { user: User }) {
  const name = user.displayName ?? '';
  return <div className="flex items-center gap-3 rounded-[1rem] border border-border bg-surface py-3 ps-3.5 pe-5">
    <Avatar src={user.photoURL ?? undefined} alt="" initials={initials(name).slice(0, 1)} className="text-[1.1rem]" />
    <RowText title={<bdi className="block truncate">{name}</bdi>} detail={<bdi className="block truncate">{user.email}</bdi>} />
    <img src="/google.svg" alt="Google" className="size-5" />
  </div>;
}
