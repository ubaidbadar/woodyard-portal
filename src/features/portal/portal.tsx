import type { User } from 'firebase/auth';
import useFirebaseDocument from '../../hooks/useFirebaseDocument';
import PortalHeader from './portal_header';
import BusinessPicker from './business_picker';
import QueryState from './query_state';
import Workspace from './workspace';
import usePortalNavigation from './usePortalNavigation';
import type { BusinessChoice, Profile } from './types';

export default function Portal({ user }: { user: User }) {
  const result = useFirebaseDocument<Profile>('users/' + user.uid);
  const nav = usePortalNavigation();
  const businesses: BusinessChoice[] = Object.entries(result.data?.businesses ?? {})
    .map(([id, membership]) => ({ ...membership, id }))
    .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  const opened = businesses.find(business => business.id === nav.business);
  if (opened) return <Workspace key={opened.id} business={opened} uid={user.uid} />;
  const name = result.data?.name ?? user.displayName;
  return <>
    <PortalHeader />
    <main className="view mx-auto max-w-xl px-4 py-12 sm:py-20">
      <div>
        <p className="mb-2 font-semibold text-accent">{name ? `Welcome, ${name}` : 'Welcome'}</p>
        <h1>Choose your business</h1>
      </div>
      <QueryState query={result}>{() =>
        <BusinessPicker businesses={businesses} onOpen={business => nav.open(business.id)} />}
      </QueryState>
    </main>
  </>;
}
