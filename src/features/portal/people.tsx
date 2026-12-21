import { Activity } from 'react';
import { useDirectory } from './useFirebaseData';
import usePortalNavigation from './usePortalNavigation';
import QueryState from './query_state';
import Directory from './directory';
import Ledger from './ledger';
import PageHeading from './page_heading';

export default function People({ base, workshops }: { base: string; workshops: boolean }) {
  const path = base + (workshops ? '/workshops' : '/people');
  const result = useDirectory(path);
  const { ledger, back, direction } = usePortalNavigation();
  return <QueryState query={result}>{rows => {
    const all = workshops ? rows : rows.filter(row => row.type !== 'Workshop');
    const current = ledger && all.find(row => row.id === ledger);
    return <>
      <Activity mode={current ? 'hidden' : 'visible'}>
        <div className="view" data-direction={direction === 'back' ? 'back' : undefined}>
          <PageHeading title={workshops ? 'Workshops' : 'People'}>Select a record to view its ledger.</PageHeading>
          <Directory rows={all} workshops={workshops} />
        </div>
      </Activity>
      {current && <Ledger key={current.id} path={path + '/' + current.id} name={current.name || 'Person'} onClose={back} />}
    </>;
  }}</QueryState>;
}
