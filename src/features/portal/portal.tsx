import { useState } from 'react';
import type { User } from 'firebase/auth';
import useFirebaseDocument from '../../hooks/useFirebaseDocument';
import BusinessPicker from './business_picker';
import QueryState from './query_state';
import Workspace from './workspace';
import type { BusinessChoice, Profile } from './types';

export default function Portal({ user }: { user: User }) {
  const result = useFirebaseDocument<Profile>('users/' + user.uid);
  const [selected, setSelected] = useState<string | null>(null);
  return <QueryState query={result}>{profile => {
    const businesses: BusinessChoice[] = Object.entries(profile?.businesses ?? {}).map(([id, membership]) => ({ ...membership, id }));
    const opened = businesses.find(business => business.id === selected);
    return opened ? <Workspace key={opened.id} business={opened} uid={user.uid} onBack={() => setSelected(null)} />
      : <BusinessPicker businesses={businesses} onOpen={business => setSelected(business.id)} name={profile?.name ?? user.displayName ?? ''} />;
  }}</QueryState>;
}
