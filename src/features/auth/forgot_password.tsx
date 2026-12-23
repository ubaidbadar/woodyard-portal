import { useState } from 'react';
import { Mail } from 'lucide-react';
import { resetPassword } from '../../auth';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Notice, SaveButton, SaveError, TextField } from '../shared/basics';
import AuthFrame from './auth_frame';
import GoogleButton from './google_button';

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const saving = useSave();
  const { busy, errorOf, save, clear } = saving;
  return <AuthFrame title={t('Forgot password')} hint={t('Type the email you used to sign up. We send you a link to make a new password.')} back="/login">
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(() => resetPassword(email), () => setSent(true)); }}>
      <TextField label={t('Email')} icon={Mail} type="email" dir="ltr" autoComplete="email" placeholder="name@gmail.com" value={email} onText={(text) => { setEmail(text); setSent(false); }} error={errorOf('email')} />
      {sent ? <Notice title={t('Check your email')}>{t('If an account exists, check your email for a reset link.')}</Notice>
        : <Notice title={t('Signed up with a phone number?')}>{t('Staff: ask your owner. They can make a new password for you in Staff. Owners: sign in with Google, or add an email in Account while you are logged in.')}</Notice>}
      <SaveError form={saving} boxes={['email']} />
      <SaveButton form={saving} className="btn btn-primary btn-large">{t(sent ? 'Send again' : 'Send reset link')}</SaveButton>
      <GoogleButton disabled={busy} />
    </form>
  </AuthFrame>;
}
