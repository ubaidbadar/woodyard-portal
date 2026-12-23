import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronRight } from 'lucide-react';
import { openedProfile, rememberPlace } from '../../auth/session';
import { showLogin } from '../../auth/login_id';
import { initials } from '../../data/format';
import type { Role } from '../../data/model';
import useDocument from '../../hooks/useDocument';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import AppLoading from '../shared/app_loading';
import Brand from '../shared/brand';
import { QueryState } from '../shared/parts';
import SetupFrame from '../shared/setup_frame';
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
  const [chosen, setChosen] = useState(remembered);
  // A business is not opened until the server has all of it; the form stays, busy, and gives way to the next step in one go.
  const [making, setMaking] = useState<'saving' | 'opening' | 'done' | null>(null);
  const query = useDocument('users/' + user.uid, (d) => toProfile(d as Record<string, unknown>));
  const [first] = useState(() => { const data = openedProfile(user.uid); return data && toProfile(data); });
  const data = query.data ?? first;
  const list = data?.businesses ?? [];
  const open = making === 'saving' ? undefined : list.find((b) => b.id === chosen) ?? (list.length === 1 ? list[0] : undefined);
  const profile = { name: data?.name || user.displayName || '', login: data?.login || showLogin(user.email ?? '') };
  const missing = !data && !query.error && query.loading;
  const none = !missing && !query.error && list.length === 0;
  useEffect(() => { if (none) rememberPlace('setup'); }, [none]);

  if (missing) return <AppLoading />;
  return <>
    {open && <OpenWorkspace key={open.id} bid={open.id} user={user} profile={profile} isNew={making !== null} onReady={() => { if (making) setMaking('done'); }}
      switchBusiness={list.length > 1 ? () => { remember(''); setChosen(''); } : undefined}>
      <Pages />
    </OpenWorkspace>}
    {(making === 'saving' || making === 'opening' || none) && <NewBusiness me={profile} onMaking={setMaking} />}
    {!open && !making && !none && <ChooseBusiness query={query} list={list} onChoose={(id) => { remember(id); setChosen(id); }} />}
  </>;
}

function ChooseBusiness({ query, list, onChoose }: { query: FirebaseQuery<Profile | null>; list: Profile['businesses']; onChoose: (id: string) => void }) {
  const { t } = useLanguage();
  return <SetupFrame mark={<Brand />}>
    <QueryState query={query}>{() => <>
      <h1>{t('Choose your business')}</h1>
      <Card padding="sm">
        {list.map((b) => <button key={b.id} className="row" onClick={() => onChoose(b.id)}>
          <span className="avatar" aria-hidden="true">{initials(b.name)}</span>
          <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{b.name}</span><span className="sub">{b.detail || t(b.role)}</span></span>
          <ChevronRight aria-hidden="true" className="flip text-muted" />
        </button>)}
      </Card>
    </>}</QueryState>
  </SetupFrame>;
}
