import { useState } from 'react';
import { Link } from 'react-router';
import { Lock } from 'lucide-react';
import useSwapLink from '../../hooks/useSwapLink';
import { login } from '../../auth';
import { parseLogin } from '../../auth/login_id';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Checkbox, PasswordInput } from '../../ui';
import AuthFrame from './auth_frame';
import GoogleButton, { Or } from './google_button';
import LoginField, { type LoginBy } from './login_field';
import { SaveButton, SaveError } from '../shared/basics';

export default function Login() {
  const { t } = useLanguage();
  const swap = useSwapLink();
  const [by, setBy] = useState<LoginBy>('phone');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [stay, setStay] = useState(true);
  const saving = useSave({ id: !parseLogin(id) && 'Type a phone number like 0300 1234567, or an email', password: !password && 'Type your password' });
  const { busy, errorOf, save, clear } = saving;
  return <AuthFrame title={t('Welcome back')} hint={t('Owners and staff log in here.')}>
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(() => login(id, password, stay)); }}>
      <LoginField label={t('Log in with')} by={by} onBy={(next) => { setBy(next); clear(); }} value={id} onText={setId} error={errorOf('id')} />
      <PasswordInput label={t('Password')} icon={Lock} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errorOf('password')} />
      <div className="flex items-center justify-between gap-2">
        <Checkbox label={t('Stay logged in')} checked={stay} onChange={(event) => setStay(event.target.checked)} />
        <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-bold text-accent">{t('Forgot password?')}</Link>
      </div>
      <SaveError form={saving} boxes={['id', 'password']} />
      <SaveButton form={saving} className="btn btn-primary btn-large">{t('Log in')}</SaveButton>
      <Or />
      <GoogleButton disabled={busy} />
      <p className="text-center text-sm text-muted">{t('New to WoodYard?')} <Link to="/create-account" {...swap('/create-account')} className="inline-flex min-h-11 items-center font-bold text-accent">{t('Create account')}</Link></p>
    </form>
  </AuthFrame>;
}
