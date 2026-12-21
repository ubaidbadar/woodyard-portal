import { Card } from '../../ui';
import useFirebaseDocument from '../../hooks/useFirebaseDocument';
import QueryState from './query_state';
import PortalHeader from './portal_header';
import WorkspacePages from './workspace_pages';
import usePortalNavigation from './usePortalNavigation';
import type { Business, BusinessChoice, Staff } from './types';

export default function Workspace({ business, uid }: { business: BusinessChoice; uid: string }) {
  const base = 'businesses/' + business.id;
  const { switchBusiness } = usePortalNavigation();
  const membership = useFirebaseDocument<Staff>(base + '/staff/' + uid);
  const allowed = membership.data?.role === 'Owner';
  const details = useFirebaseDocument<Business>(allowed ? base : null);
  return <>
    <PortalHeader name={details.data?.name || business.name || 'Business'} />
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-7 lg:py-8">
      <QueryState query={membership} shape="start">{() => !allowed ?
        <Card className="mx-auto max-w-xl space-y-4">
          <h1 className="h3">Access restricted</h1>
          <p>The portal is available to business owners. Staff can continue to use the mobile app.</p>
          <button className="btn btn-outline" onClick={switchBusiness}>Choose another business</button>
        </Card> :
        <QueryState query={details} shape="cards">{data => !data || data.ownerUid !== uid
          ? <Card><p role="alert">Business unavailable or access removed.</p></Card>
          : <WorkspacePages base={base} cash={data.cash} kgPerMunn={data.kgPerMunn && data.kgPerMunn > 0 ? data.kgPerMunn : 40} />}
        </QueryState>}
      </QueryState>
    </main>
  </>;
}
