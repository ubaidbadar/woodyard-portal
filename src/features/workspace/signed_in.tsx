import { useState } from 'react';
import { Navigate, useLocation } from 'react-router';
import type { User } from 'firebase/auth';
import { openedProfile } from '../../auth/session';
import { showLogin } from '../../auth/login_id';
import type { Role } from '../../data/model';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import AddPhone from '../auth/add_phone';
import AuthFrame from '../auth/auth_frame';
import { Notice } from '../shared/parts';
import ChooseBusiness, { type MyBusiness } from '../start/choose_business';
import NewBusiness from '../start/new_business';
import KeepLogo from '../start/splash';
import OpenWorkspace from './open_workspace';
import Opening from './opening';
import Pages from './pages';
import PastLogin from './past_login';

interface Profile { name: string; login: string; phone: string; businesses: MyBusiness[] }
const toProfile = (d: Record<string, unknown>): Profile => ({
  name: String(d.name ?? ''), login: String(d.login ?? ''), phone: String(d.phone ?? ''),
  businesses: Object.entries((d.businesses ?? {}) as Record<string, { name?: string; role?: Role; detail?: string; logoPhotoId?: string | null }>)
    .map(([id, b]) => ({ id, name: b.name ?? '', role: b.role ?? 'Assistant', detail: b.detail ?? '', logo: b.logoPhotoId ?? null })).sort((a, b) => a.name.localeCompare(b.name)),
});

const KEY = 'woodyard-business';
const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = (id: string) => { try { localStorage.setItem(KEY, id); } catch { /* Asked again next time. */ } };

/** Addresses that only make sense before a business is open. */
const AWAY = /^\/(welcome|login|create-account|forgot-password|new-password|choose-business|your-phone)$/;

/** After login: opens the only business by itself, asks when there are several, and sets one up when there is none. */
export default function SignedIn({ user }: { user: User }) {
  const [chosen, setChosen] = useState(remembered);
  const { pathname, search, state } = useLocation();
  const { t } = useLanguage();
  // A business is not opened until the server has all of it; the form stays, busy, and gives way to the next step in one go.
  const [making, setMaking] = useState<'saving' | 'opening' | 'done' | null>(null);
  // An owner adds one more business: the setup opens, and Back returns to the one that was open.
  const [adding, setAdding] = useState(false);
  const query = useDocument('users/' + user.uid, (d) => toProfile(d as Record<string, unknown>));
  const [first] = useState(() => { const data = openedProfile(user.uid); return data && toProfile(data); });
  const data = query.data ?? first;
  const list = data?.businesses ?? [];
  const open = making === 'saving' || (adding && !making) ? undefined : list.find((b) => b.id === chosen) ?? (list.length === 1 ? list[0] : undefined);
  const login = data?.login || showLogin(user.email ?? '');
  const phone = data?.phone || '';
  const profile = { name: data?.name || user.displayName || '', login, phone };
  const missing = !data && !query.error && query.loading;
  const none = !missing && !query.error && list.length === 0;
  // Each of these screens has its own address; anything else waits in `next` and opens afterwards.
  const at = (path: string) => (pathname === path ? null : <Navigate to={path} replace state={{ next: AWAY.test(pathname) ? undefined : pathname + search }} />);
  const next = (state as { next?: string } | null)?.next ?? '/';

  if (missing) return <KeepLogo><Opening /></KeepLogo>;
  if (query.error && !data) return <AuthFrame title={t('Something went wrong')}>
    <Notice tone="bad">{t(query.error)}</Notice>
    <button className="btn btn-primary btn-large" onClick={query.refetch}>{t('Try again')}</button>
  </AuthFrame>;
  // Google gives only a name and an email, and a login whose records are gone has no phone either: a new business needs one.
  if (none && !making && !phone && login.includes('@')) return <>{at('/your-phone')}<AddPhone user={user} /></>;
  const setup = making === 'saving' || making === 'opening' || none || (adding && !making);
  // The screen shows together with its new address, so there is never an empty moment between the two.
  if (!open && !setup) return <>{at('/choose-business')}<ChooseBusiness list={list} onChoose={(id) => { remember(id); setChosen(id); }} /></>;
  return <>
    {setup && at('/setup')}
    {open && !(setup && pathname !== '/setup') && (AWAY.test(pathname) ? <><PastLogin to={next} /><KeepLogo><Opening /></KeepLogo></> : <OpenWorkspace key={open.id} bid={open.id} user={user} profile={profile} isNew={making !== null} onReady={() => { if (making) { setMaking('done'); setAdding(false); } }}
      businesses={list} openBusiness={(id) => { remember(id); setMaking(null); setChosen(id); }} addBusiness={() => { setMaking(null); setAdding(true); }}
      switchBusiness={list.length > 1 ? () => { remember(''); setChosen(''); } : undefined}>
      <Pages />
    </OpenWorkspace>)}
    {setup && <NewBusiness me={profile} onMaking={setMaking} onMade={(id) => { remember(id); setChosen(id); }} onBack={adding && !making ? () => setAdding(false) : undefined} />}
  </>;
}
