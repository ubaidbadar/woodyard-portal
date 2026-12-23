import { useState } from 'react';
import { Link } from 'react-router';
import { Lock, UserRound } from 'lucide-react';
import useSwapLink from '../../hooks/useSwapLink';
import { signUpMistakes } from '../../auth/login_id';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { PasswordInput } from '../../ui';
import { Notice, TextField } from '../shared/basics';
import AuthFrame from './auth_frame';
import GoogleButton, { Or } from './google_button';
import LoginField, { type LoginBy } from './login_field';

const boxes = ['name', 'phone', 'email', 'password'];

export default function CreateAccount() {
  const { t } = useLanguage();
  const swap = useSwapLink();
  const [by, setBy] = useState<LoginBy>('phone');
  const [name, setName] = useState('');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const account = { name, [by]: id, password };
  const { busy, error, errorOf, save, clear } = useSave(signUpMistakes(account));
  const create = async () => (await import('../../auth/account')).createAccount(account);
  return <AuthFrame title={t('Create account')} back="/welcome">
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(create); }}>
      <GoogleButton label="Sign up with Google" disabled={busy} />
      <Or />
      <TextField label={t('Your name')} icon={UserRound} autoComplete="name" placeholder={t('Full name')} value={name} onText={setName} error={errorOf('name')} />
      <LoginField label={t('Sign up with')} by={by} onBy={(next) => { setBy(next); clear(); }} value={id} onText={setId} error={errorOf(by)} autoComplete={by === 'phone' ? 'tel' : 'email'} />
      <PasswordInput label={t('Password')} icon={Lock} autoComplete="new-password" hint={t('At least 6 letters or numbers.')} value={password} onChange={(event) => setPassword(event.target.value)} error={errorOf('password')} />
      {error && !boxes.some(errorOf) && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary btn-large" disabled={busy} aria-busy={busy}>{t('Create account')}</button>
      <p className="text-[0.8125rem] text-muted">{t('No code and no email to confirm. You can start right away.')}</p>
      <Link to="/login" {...swap('/login')} className="flex min-h-11 items-center justify-center text-[0.9375rem] font-bold text-accent">{t('I already have an account')}</Link>
    </form>
  </AuthFrame>;
}
