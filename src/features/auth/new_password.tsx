import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Lock } from 'lucide-react';
import { firebaseMessage } from '../../auth/firebase_error';
import { checkResetLink, saveNewPassword } from '../../auth/session';
import { UserError } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { PasswordInput } from '../../ui';
import { Notice } from '../shared/basics';
import KeepLogo from '../start/splash';
import AuthFrame from './auth_frame';

/** Opened from the reset email: /new-password?oobCode=... */
export default function NewPassword() {
  const { t } = useLanguage();
  const code = useSearchParams()[0].get('oobCode') ?? '';
  const [link, setLink] = useState<{ ok: boolean; problem?: string }>();
  const [form, setForm] = useState({ password: '', again: '' });
  const [done, setDone] = useState(false);
  const { busy, error, errorOf, save, clear } = useSave();
  useEffect(() => {
    let here = true;
    checkResetLink(code).then(() => here && setLink({ ok: true }), (problem: unknown) => here && setLink({ ok: false, problem: firebaseMessage(problem) }));
    return () => { here = false; };
  }, [code]);
  if (!link) return <KeepLogo />;
  if (!link.ok || done) return <AuthFrame title={t(done ? 'Password changed' : 'This link does not work')} back="/login">
    <Notice tone={done ? 'info' : 'bad'}>{t(done ? 'Log in with your new password.' : link.problem ?? '')}</Notice>
    <Link to={done ? '/login' : '/forgot-password'} replace className="btn btn-primary btn-large">{t(done ? 'Log in' : 'Send a new link')}</Link>
  </AuthFrame>;
  return <AuthFrame title={t('New password')} back="/login">
    <form noValidate onInput={clear} className="auth-form" onSubmit={(event) => { event.preventDefault(); void save(async () => {
      if (form.password.length < 6) throw new UserError('At least 6 letters or numbers.', 'password');
      if (form.password !== form.again) throw new UserError('The two passwords are not the same.', 'again');
      await saveNewPassword(code, form.password);
    }, () => setDone(true)); }}>
      <Notice icon={Check} title={t('Link is correct.')}>{t('Now choose a new password.')}</Notice>
      <PasswordInput label={t('New password')} icon={Lock} autoComplete="new-password" hint={t('At least 6 letters or numbers.')} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} error={errorOf('password')} />
      <PasswordInput label={t('Type it again')} icon={Lock} autoComplete="new-password" value={form.again} onChange={(event) => setForm({ ...form, again: event.target.value })} error={errorOf('again')} />
      {error && !errorOf('password') && !errorOf('again') && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary btn-large" disabled={busy} aria-busy={busy}>{t('Save password')}</button>
    </form>
  </AuthFrame>;
}
