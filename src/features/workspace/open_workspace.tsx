import type { ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { inCities } from '../../data/lists';
import { toBusiness, toPerson, toStaff, toWarehouse } from '../../data/read';
import { createRepo } from '../../data/repo';
import useCollection from '../../hooks/useCollection';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import Loading from '../shared/loading';
import { WorkspaceContext, type Workspace } from './workspace';

interface Props {
  bid: string;
  user: User;
  profile: { name: string; login: string };
  switchBusiness?: () => void;
  children: ReactNode;
}

/** Opens one business for this login and keeps its people, workshops and warehouses live for every page. */
export default function OpenWorkspace({ bid, user, profile, switchBusiness, children }: Props) {
  const { t } = useLanguage();
  const base = `businesses/${bid}`;
  const staff = useDocument(`${base}/staff/${user.uid}`, toStaff);
  const path = staff.data ? base : null;
  const business = useDocument(path, toBusiness);
  const people = useCollection(path && `${path}/people`, (d) => toPerson(d), { order: 'nameLower' });
  const workshops = useCollection(path && `${path}/workshops`, (d) => toPerson(d, true), { order: 'nameLower' });
  const warehouses = useCollection(path && `${path}/warehouses`, toWarehouse, { order: 'name' });

  const failed = [staff, business, people, workshops, warehouses].find((query) => query.error);
  if (failed || staff.data === null || business.data === null) return <Card className="mx-auto mt-16 max-w-xl space-y-4">
    <p role="alert">{failed?.error ?? t('Business unavailable or access removed.')}</p>
    <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
    {switchBusiness && <button className="btn btn-ghost" onClick={switchBusiness}>{t('Switch business')}</button>}
  </Card>;
  if (!staff.data || !business.data || !people.data || !workshops.data || !warehouses.data) return <Loading shape="start" />;

  const { role, permissions, cities } = staff.data;
  const owner = role === 'Owner';
  const everyone = [...people.data.filter((p) => p.type !== 'Workshop'), ...workshops.data].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  const me = { uid: user.uid, name: staff.data.name || profile.name, login: profile.login, role };
  const workspace: Workspace = {
    base, business: business.data, settingUp: owner && !business.data.setupDone, me, can: (permission) => owner || permissions.includes(permission), everyone,
    people: owner ? everyone : inCities(everyone, cities), byId: new Map(everyone.map((p) => [p.id, p])), warehouses: warehouses.data, switchBusiness,
    repo: createRepo({ bid, me, kgPerMunn: business.data.kgPerMunn, people: everyone, warehouses: warehouses.data }),
  };
  return <WorkspaceContext value={workspace}>{children}</WorkspaceContext>;
}
