import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Lock } from 'lucide-react';
import { firebaseMessage } from '../../auth/firebase_error';
import { checkResetLink, saveNewPassword } from '../../auth/session';
import { UserError } from '../../data/model';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { PasswordInput } from '../../ui';
import { Notice, SaveButton, SaveError } from '../shared/basics';
import KeepLogo from '../start/splash';
import AuthFrame from './auth_frame';
import useFields from '../../hooks/useFields';

/** Opened from the reset email: /new-password?oobCode=... */
export default function NewPassword() {
  const { t } = useLanguage();
  const code = useSearchParams()[0].get('oobCode') ?? '';
  const [link, setLink] = useState<{ ok: boolean; problem?: string }>();
  const [form, set] = useFields({ password: '', again: '' });
  const [done, setDone] = useState(false);
  const saving = useSave();
  const { errorOf, save, clear } = saving;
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
      <PasswordInput label={t('New password')} icon={Lock} autoComplete="new-password" hint={t('At least 6 letters or numbers.')} value={form.password} onChange={(event) => set({ password: event.target.value })} error={errorOf('password')} />
      <PasswordInput label={t('Type it again')} icon={Lock} autoComplete="new-password" value={form.again} onChange={(event) => set({ again: event.target.value })} error={errorOf('again')} />
      <SaveError form={saving} boxes={['password', 'again']} />
      <SaveButton form={saving} className="btn btn-primary btn-large">{t('Save password')}</SaveButton>
    </form>
  </AuthFrame>;
}
