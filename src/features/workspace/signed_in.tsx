import { useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronRight } from 'lucide-react';
import { logout } from '../../auth';
import { showLogin } from '../../auth/login_id';
import { initials } from '../../data/format';
import type { Role } from '../../data/model';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import AppLoading from '../shared/app_loading';
import Brand from '../shared/brand';
import { QueryState } from '../shared/parts';
import NewBusiness from './new_business';
import OpenWorkspace from './open_workspace';
import Pages from './pages';

interface Profile { name: string; login: string; businesses: { id: string; name: string; role: Role; detail: string }[] }
const toProfile = (d: Record<string, unknown>): Profile => ({
  name: String(d.name ?? ''), login: String(d.login ?? ''),
  businesses: Object.entries((d.businesses ?? {}) as Record<string, { name?: string; role?: Role; detail?: string }>)
    .map(([id, b]) => ({ id, name: b.name ?? '', role: b.role ?? 'Assistant', detail: b.detail ?? '' })).sort((a, b) => a.name.localeCompare(b.name)),
});

const KEY = 'woodyard-business';
const remembered = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const remember = (id: string) => { try { localStorage.setItem(KEY, id); } catch { /* Asked again next time. */ } };

/** After login: opens the only business by itself, asks when there are several, and sets one up when there is none. */
export default function SignedIn({ user }: { user: User }) {
  const { t } = useLanguage();
  const [chosen, setChosen] = useState(remembered);
  const query = useDocument('users/' + user.uid, (d) => toProfile(d as Record<string, unknown>));
  const list = query.data?.businesses ?? [];
  const open = list.find((b) => b.id === chosen) ?? (list.length === 1 ? list[0] : undefined);
  const profile = { name: query.data?.name || user.displayName || '', login: query.data?.login || showLogin(user.email ?? '') };
  if (open) return <OpenWorkspace key={open.id} bid={open.id} user={user} profile={profile} switchBusiness={list.length > 1 ? () => { remember(''); setChosen(''); } : undefined}>
    <Pages />
  </OpenWorkspace>;
  if (query.loading) return <AppLoading />;
  return <main className="view mx-auto max-w-xl px-4 py-4 tab:py-16">
    <div className="flex items-center justify-between text-ink"><Brand /><button className="btn btn-ghost" onClick={() => void logout()}>{t('Log out')}</button></div>
    <QueryState query={query}>{() => list.length === 0 ? <NewBusiness me={profile} /> : <>
      <h1>{t('Choose your business')}</h1>
      <Card padding="sm">
        {list.map((b) => <button key={b.id} className="row" onClick={() => { remember(b.id); setChosen(b.id); }}>
          <span className="avatar" aria-hidden="true">{initials(b.name)}</span>
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{b.name}</span><span className="sub">{b.detail || t(b.role)}</span></span>
          <ChevronRight aria-hidden="true" className="flip text-muted" />
        </button>)}
      </Card>
    </>}</QueryState>
  </main>;
}
