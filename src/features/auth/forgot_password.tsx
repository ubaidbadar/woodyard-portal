import { useState } from 'react';
import { Mail } from 'lucide-react';
import { resetPassword } from '../../auth';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Notice, TextField } from '../shared/basics';
import AuthFrame from './auth_frame';
import GoogleButton from './google_button';

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, errorOf, save, clear } = useSave();
  return <AuthFrame title={t('Forgot password')} hint={t('Type the email you used to sign up. We send you a link to make a new password.')} back="/login">
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(() => resetPassword(email), () => setSent(true)); }}>
      <TextField label={t('Email')} icon={Mail} type="email" dir="ltr" autoComplete="email" placeholder="name@gmail.com" value={email} onText={(text) => { setEmail(text); setSent(false); }} error={errorOf('email')} />
      {sent ? <Notice title={t('Check your email')}>{t('If an account exists, check your email for a reset link.')}</Notice>
        : <Notice title={t('Signed up with a phone number?')}>{t('Staff: ask your owner. They can make a new password for you in Staff. Owners: sign in with Google, or add an email in Account while you are logged in.')}</Notice>}
      {error && !errorOf('email') && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary btn-large" disabled={busy} aria-busy={busy}>{t(sent ? 'Send again' : 'Send reset link')}</button>
      <GoogleButton disabled={busy} />
    </form>
  </AuthFrame>;
}
