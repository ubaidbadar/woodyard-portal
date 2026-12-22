import { useEffect, useEffectEvent, useState } from 'react';
import { loginGoogle, login, resetPassword } from '../../auth';
import { showOneTap } from '../../auth/oneTap';
import { loginGoogleToken } from '../../auth/session';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Checkbox, Chips, PasswordInput } from '../../ui';
import { TextField } from '../shared/fields';
import { Notice } from '../shared/parts';
import AuthFrame from './auth_frame';

type Screen = 'login' | 'create' | 'reset';

type GoogleSave = ReturnType<typeof useSave>;

export default function AccountScreens() {
  const [screen, setScreen] = useState<Screen>('login');
  const google = useSave();
  const tapped = useEffectEvent((idToken: string) => void google.save(() => loginGoogleToken(idToken)));
  useEffect(() => showOneTap((idToken) => tapped(idToken)), []);
  const go = (next: Screen) => { google.clear(); setScreen(next); };
  return <AuthFrame key={screen}>{screen === 'login' ? <Login go={go} google={google} /> : screen === 'create' ? <Create go={go} google={google} /> : <Reset go={go} />}</AuthFrame>;
}

function Google({ busy, google }: { busy: boolean; google: GoogleSave }) {
  const { t } = useLanguage();
  return <>
    <p className="flex items-center gap-3 text-sm text-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{t('or')}</p>
    <button type="button" className="btn btn-outline w-full" disabled={busy || google.busy} aria-busy={google.busy} onClick={() => google.save(loginGoogle)}>
      <img src="/google.svg" alt="" className="size-5" />{t('Continue with Google')}
    </button>
    {google.error && <Notice tone="bad">{google.error}</Notice>}
  </>;
}

function Login({ go, google }: { go: (screen: Screen) => void; google: GoogleSave }) {
  const { t } = useLanguage();
  const [by, setBy] = useState<'Phone' | 'Email'>('Phone');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [stay, setStay] = useState(true);
  const { busy, error, errorOf, save, clear } = useSave();
  return <form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(() => login(id, password, stay)); }}>
    <div>
      <h1>{t('Log in')}</h1>
      <p className="mt-1 text-muted">{t('Use your phone number or email and your password.')}</p>
    </div>
    <Chips label={t('Log in')} options={[['Phone', t('Phone')], ['Email', t('Email')]] as const} value={by} onChange={(next) => { setBy(next); setId(''); clear(); }} />
    {by === 'Phone' ? <TextField key="phone" label={t('Phone number')} type="tel" dir="ltr" autoComplete="username" placeholder="0300 1234567" value={id} onText={setId} error={errorOf('id')} required />
      : <TextField key="email" label={t('Email')} type="email" dir="ltr" autoComplete="username" placeholder="name@gmail.com" value={id} onText={setId} error={errorOf('id')} required />}
    <PasswordInput label={t('Password')} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errorOf('password')} required />
    <div className="flex items-center justify-between gap-4">
      <Checkbox label={t('Stay logged in')} checked={stay} onChange={(event) => setStay(event.target.checked)} />
      <button type="button" className="btn btn-text text-sm text-accent" onClick={() => go('reset')}>{t('Forgot password?')}</button>
    </div>
    {error && !errorOf('id') && !errorOf('password') && <Notice tone="bad">{error}</Notice>}
    <button className="btn btn-primary w-full" disabled={busy || google.busy} aria-busy={busy}>{t('Log in')}</button>
    <Google busy={busy} google={google} />
    <p className="text-center text-sm text-muted">{t('New to WoodYard?')} <button type="button" className="cursor-pointer font-bold text-accent" onClick={() => go('create')}>{t('Create account')}</button></p>
  </form>;
}

function Create({ go, google }: { go: (screen: Screen) => void; google: GoogleSave }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' });
  const set = (field: keyof typeof form) => (text: string) => setForm({ ...form, [field]: text });
  const { busy, error, errorOf, save, clear } = useSave();
  return <form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(async () => (await import('../../auth/account')).createAccount(form.name, form.phone, form.email, form.password)); }}>
    <div>
      <h1>{t('Create account')}</h1>
      <p className="mt-1 text-muted">{t('The same login works on your phone.')}</p>
    </div>
    <TextField label={t('Your name')} autoComplete="name" value={form.name} onText={set('name')} error={errorOf('name')} required />
    <TextField label={t('Phone number')} type="tel" dir="ltr" autoComplete="tel" placeholder="0300 1234567" value={form.phone} onText={set('phone')} error={errorOf('phone')} required />
    <TextField label={t('Email (optional)')} type="email" dir="ltr" autoComplete="email" placeholder="name@gmail.com" value={form.email} onText={set('email')} error={errorOf('email')} />
    <PasswordInput label={t('Password')} autoComplete="new-password" minLength={6} placeholder={t('At least 6 letters or numbers.')} value={form.password} onChange={(event) => set('password')(event.target.value)} error={errorOf('password')} required />
    {error && !['name', 'phone', 'email', 'password'].some(errorOf) && <Notice tone="bad">{error}</Notice>}
    <button className="btn btn-primary w-full" disabled={busy || google.busy} aria-busy={busy}>{t('Create account')}</button>
    <Google busy={busy} google={google} />
    <p className="text-center text-sm text-muted">{t('Already have an account?')} <button type="button" className="cursor-pointer font-bold text-accent" onClick={() => go('login')}>{t('Log in')}</button></p>
  </form>;
}

function Reset({ go }: { go: (screen: Screen) => void }) {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, errorOf, save, clear } = useSave();
  return <form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(() => resetPassword(email), () => setSent(true)); }}>
    <div>
      <h1>{t('Reset your password')}</h1>
      <p className="mt-1 text-muted">{t('Enter the email connected to your account.')}</p>
    </div>
    <TextField label={t('Email')} type="email" dir="ltr" autoComplete="email" value={email} onText={(text) => { setEmail(text); setSent(false); }} error={errorOf('email')} required />
    {error && !errorOf('email') && <Notice tone="bad">{error}</Notice>}
    {sent && <Notice>{t('If an account exists, check your email for a reset link.')}</Notice>}
    <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy}>{t('Send reset link')}</button>
    <button type="button" className="btn btn-ghost w-full" onClick={() => go('login')}>{t('Back to login')}</button>
  </form>;
}
