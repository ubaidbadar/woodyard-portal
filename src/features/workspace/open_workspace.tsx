import { useEffectEvent, useLayoutEffect, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { inCities } from '../../data/lists';
import type { Person, Warehouse } from '../../data/model';
import { toBusiness, toPerson, toStaff, toWarehouse } from '../../data/read';
import { createRepo } from '../../data/repo';
import useCollection from '../../hooks/useCollection';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import KeepLogo from '../start/splash';
import Opening from './opening';
import { WorkspaceContext, type Workspace } from './workspace';

interface Props {
  bid: string;
  user: User;
  profile: { name: string; login: string };
  switchBusiness?: () => void;
  /** Made a moment ago, so its lists are known to be empty and nobody has to wait for them. */
  isNew?: boolean;
  /** Everything it needs is here and the first page shows. */
  onReady?: () => void;
  children: ReactNode;
}

/** Tells whoever waits that the business is here. */
function Ready({ onReady }: { onReady?: () => void }) {
  const ready = useEffectEvent(() => onReady?.());
  useLayoutEffect(() => { ready(); }, []);
  return null;
}

/** Opens one business for this login and keeps its people, workshops and warehouses live for every page. */
export default function OpenWorkspace({ bid, user, profile, switchBusiness, isNew = false, onReady, children }: Props) {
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
    <p role="alert">{t(failed?.error ?? 'Business unavailable or access removed.')}</p>
    <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
    {switchBusiness && <button className="btn btn-ghost" onClick={switchBusiness}>{t('Switch business')}</button>}
  </Card>;
  const [everybody, makers, places] = [people, workshops, warehouses].map((query) => query.data ?? (isNew ? [] : undefined)) as [Person[]?, Person[]?, Warehouse[]?];
  if (!staff.data || !business.data || !everybody || !makers || !places) return isNew ? null : <KeepLogo><Opening /></KeepLogo>;

  const { role, permissions, cities, warehouseIds } = staff.data;
  const owner = role === 'Owner';
  const everyone = [...everybody.filter((p) => p.type !== 'Workshop'), ...makers].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  const me = { uid: user.uid, name: staff.data.name || profile.name, login: profile.login, role };
  // None ticked, or none of them left: all of them.
  const own = owner || !places.some((w) => warehouseIds.includes(w.id)) ? null : warehouseIds;
  const sees = (id: string) => !own || own.includes(id);
  const workspace: Workspace = {
    base, business: business.data, settingUp: owner && !business.data.setupDone, me, can: (permission) => owner || permissions.includes(permission), everyone,
    people: owner ? everyone : inCities(everyone, cities), byId: new Map(everyone.map((p) => [p.id, p])), warehouses: places.filter((w) => sees(w.id)), everyWarehouse: places,
    mine: (entry) => !entry.warehouseId || sees(entry.warehouseId) || (entry.toWarehouseId !== null && sees(entry.toWarehouseId)), switchBusiness,
    repo: createRepo({ bid, me, kgPerMunn: business.data.kgPerMunn, people: everyone, warehouses: places }),
  };
  return <WorkspaceContext value={workspace}><Ready onReady={onReady} />{children}</WorkspaceContext>;
}
