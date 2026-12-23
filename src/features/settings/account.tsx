import { useState } from 'react';
import { ArrowLeftRight, LogOut } from 'lucide-react';
import { logout, useAuth } from '../../auth';
import { addEmail, changePassword, connectGoogle, deleteAccount, hasGoogle, hasPassword } from '../../auth/account';
import { UserError } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { ConfirmModal, PasswordInput, toast } from '../../ui';
import Modal from '../../ui/modal';
import { TextField } from '../shared/fields';
import { Face, Notice, Panel } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import SettingsFrame from './settings_frame';

type Kind = 'password' | 'email' | 'delete';

function ChangePanel({ kind, ...tools }: OverlayProps & { kind: Kind }) {
  const { t } = useLanguage();
  const { me } = useWorkspace();
  const { user } = useAuth();
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const { busy, error, save, clear } = useSave();
  const secret = user ? hasPassword(user) : false;
  const work = {
    password: async () => { if (first.length < 6) throw new UserError('At least 6 letters or numbers.'); if (first !== second) throw new UserError('The two passwords are not the same.'); await changePassword(first); toast.success(t('Saved')); },
    email: async () => { await addEmail(first, me.login); toast.success(t('Sent. Open the link in your email, then log in again.')); },
    delete: async () => { if (secret && !first) throw new UserError('Type your password.'); await deleteAccount(first, me.login); },
  }[kind];
  const title = { password: 'Change password', email: 'Add email', delete: 'Delete account' }[kind];
  return <Modal {...tools} title={t(title)}><form noValidate onInput={clear} className="space-y-4" onSubmit={(event) => { event.preventDefault(); void save(work, tools.close); }}>
    {kind === 'email' && <><p className="text-sm">{t('If you forget your password, we send the reset link here. You still log in with your phone.')}</p><TextField label={t('Email')} type="email" dir="ltr" placeholder="name@gmail.com" value={first} onText={setFirst} required /></>}
    {kind === 'password' && <><PasswordInput label={t('New password')} autoComplete="new-password" value={first} onChange={(event) => setFirst(event.target.value)} required /><PasswordInput label={t('Type it again')} autoComplete="new-password" value={second} onChange={(event) => setSecond(event.target.value)} required /></>}
    {kind === 'delete' && <><p className="text-sm">{t('You will not be able to log in again. Your business records stay for your staff.')}</p>{secret && <PasswordInput label={t('Your password')} autoComplete="current-password" value={first} onChange={(event) => setFirst(event.target.value)} required />}</>}
    {error && <Notice tone="bad">{error}</Notice>}
    <button className={`btn w-full ${kind === 'delete' ? 'btn-danger' : 'btn-primary'}`} disabled={busy} aria-busy={busy}>{t(kind === 'email' ? 'Send link' : kind === 'delete' ? 'Delete my account' : 'Save password')}</button>
  </form></Modal>;
}
const Change = withOverlay(ChangePanel) as (props: { kind: Kind; component: OverlayTrigger }) => React.ReactNode;

export default function Account({ list }: { list?: boolean }) {
  const { t } = useLanguage();
  const { me, business, switchBusiness } = useWorkspace();
  const { user } = useAuth();
  const google = useSave();
  if (!user) return null;
  const email = user.email && !user.email.endsWith('@phone.woodyard.app') ? user.email : '';
  const line = (label: string, value: string, action?: React.ReactNode) => <div className="row"><span className="min-w-0 flex-1"><span className="block font-semibold text-ink">{t(label)}</span><span className="sub wrap-anywhere">{value}</span></span>{action}</div>;
  return <SettingsFrame title={t('Account')} list={list}>
    <Panel><div className="flex items-center gap-4"><Face name={me.name} className="size-14 text-lg" /><div><p className="text-lg font-extrabold text-ink">{me.name}</p><p className="text-sm text-muted">{t(me.role)} · {business.name}</p></div></div></Panel>
    <Panel>
      {line('Sign in with', me.login)}
      {line('Email', email || t('Not added · add one to reset your password'), !email && <Change kind="email" component={({ open }) => <button className="btn btn-outline" onClick={open}>{t('Add')}</button>} />)}
      {hasPassword(user) && line('Password', '••••••', <Change kind="password" component={({ open }) => <button className="btn btn-outline" onClick={open}>{t('Change')}</button>} />)}
      {line('Google', t(hasGoogle(user) ? 'Connected' : 'Not connected'), !hasGoogle(user) && <button className="btn btn-outline" disabled={google.busy} aria-busy={google.busy} onClick={() => google.save(connectGoogle, () => toast.success(t('Connected')))}>{t('Connect')}</button>)}
      {google.error && <Notice tone="bad">{google.error}</Notice>}
    </Panel>
    <Panel><div className="flex flex-wrap gap-2.5">
      {switchBusiness && <button className="btn btn-outline" onClick={switchBusiness}><ArrowLeftRight aria-hidden="true" />{t('Switch business')}</button>}
      <ConfirmModal title={t('Log out?')} description={t('You will need to log in again to open your businesses.')} confirmText={t('Log out')} cancelText={t('Cancel')} onConfirm={() => void logout()} component={({ open }) => <button className="btn btn-outline" onClick={open}><LogOut aria-hidden="true" />{t('Log out')}</button>} />
    </div></Panel>
    <div><Change kind="delete" component={({ open }) => <button className="btn btn-outline bad" onClick={open}>{t('Delete my account')}</button>} /><p className="mt-1 text-sm text-muted">{t('We ask for your password first. Your business records are not removed.')}</p></div>
  </SettingsFrame>;
}
