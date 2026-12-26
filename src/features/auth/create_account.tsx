import { useState } from 'react';
import { Link } from 'react-router';
import { Lock, Mail, Phone, UserRound } from 'lucide-react';
import useSwapLink from '../../hooks/useSwapLink';
import { signUpMistakes, type SignUp } from '../../auth/login_id';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { PasswordInput } from '../../ui';
import { PhoneField, SaveButton, SaveError, TextField } from '../shared/basics';
import AuthFrame from './auth_frame';
import GoogleButton, { Or } from './google_button';

const boxes = ['name', 'phone', 'email', 'password'];

/** The database comes only once there is an account to make. Out here because the React Compiler skips a component with an `import()`. */
const create = async (account: SignUp) => (await import('../../auth/account')).createAccount(account);

export default function CreateAccount() {
  const { t } = useLanguage();
  const swap = useSwapLink();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const account = { name, phone, email, password };
  const saving = useSave(signUpMistakes(account));
  const { busy, errorOf, save, clear } = saving;
  return <AuthFrame title={t('Create account')} back="/login">
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(() => create(account)); }}>
      <GoogleButton label="Sign up with Google" disabled={busy} />
      <Or />
      <TextField label={t('Your name')} icon={UserRound} autoComplete="name" placeholder={t('Full name')} value={name} onText={setName} error={errorOf('name')} />
      <PhoneField label={t('Phone number')} icon={Phone} inputMode="tel" autoComplete="tel" value={phone} onText={setPhone} error={errorOf('phone')} />
      <TextField label={t('Email')} icon={Mail} type="email" dir="ltr" autoComplete="email" placeholder="name@gmail.com" value={email} onText={setEmail} error={errorOf('email')} />
      <PasswordInput label={t('Password')} icon={Lock} autoComplete="new-password" hint={t('At least 6 letters or numbers.')} value={password} onChange={(event) => setPassword(event.target.value)} error={errorOf('password')} />
      <SaveError form={saving} boxes={boxes} />
      <SaveButton form={saving} className="btn btn-primary btn-large">{t('Create account')}</SaveButton>
      <p className="text-center text-[0.8125rem] text-muted">{t('Log in later with your phone or your email.')}</p>
      <Link to="/login" {...swap('/login')} className="flex min-h-11 items-center justify-center text-[0.9375rem] font-bold text-accent">{t('I already have an account')}</Link>
    </form>
  </AuthFrame>;
}
