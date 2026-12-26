import { useEffect, useEffectEvent, useLayoutEffect, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { convertCities, convertCosts } from '../../data/convert';
import { inCities } from '../../data/lists';
import type { City, Person, Warehouse } from '../../data/model';
import { toBusiness, toCity, toPerson, toStaff, toTruck, toWarehouse } from '../../data/read';
import { paidOf, waitingFor } from '../../data/truck_money';
import { cityList, cityNames, placePerson, placeWarehouse } from '../../data/words';
import { createRepo } from '../../data/repo';
import useCollection from '../../hooks/useCollection';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import KeepLogo from '../start/splash';
import type { MyBusiness } from '../start/choose_business';
import Opening from './opening';
import { WorkspaceContext, type Workspace } from './workspace';

interface Props {
  bid: string;
  user: User;
  profile: { name: string; login: string };
  switchBusiness?: () => void;
  /** Every business of this login, to go to another one or add one. */
  businesses: MyBusiness[];
  openBusiness: (id: string) => void;
  addBusiness: () => void;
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

/** Businesses looked at since this page was opened, so records without any city do not start it again. */
const converted = new Set<string>();

/** Changes old records once: city names to ids, and the full cost of the stock; true while it does. */
function useConversion(bid: string, uid: string, cities: boolean, costs: boolean) {
  const [done, setDone] = useState(false);
  const run = (cities || costs) && !done && !converted.has(bid);
  useEffect(() => {
    if (!run) return;
    // Without internet the business opens as it is, and the next visit does it.
    const jobs = [cities && convertCities(bid, uid), costs && convertCosts(bid)];
    void Promise.allSettled(jobs).finally(() => { converted.add(bid); setDone(true); });
  }, [run, bid, uid, cities, costs]);
  return run;
}

/** Opens one business for this login and keeps its people, workshops and warehouses live for every page. */
export default function OpenWorkspace({ bid, user, profile, switchBusiness, businesses, openBusiness, addBusiness, isNew = false, onReady, children }: Props) {
  const { t, urdu } = useLanguage();
  const base = `businesses/${bid}`;
  const staff = useDocument(`${base}/staff/${user.uid}`, toStaff);
  const path = staff.data ? base : null;
  const business = useDocument(path, toBusiness);
  const people = useCollection(path && `${path}/people`, (d) => toPerson(d), { order: 'nameLower' });
  const workshops = useCollection(path && `${path}/workshops`, (d) => toPerson(d, true), { order: 'nameLower' });
  const warehouses = useCollection(path && `${path}/warehouses`, toWarehouse, { order: 'name' });
  const cityDocs = useCollection(path && `${path}/cities`, toCity);
  const partners = people.data?.filter((p) => p.type === 'Partner') ?? [];
  // Only a business with partners reads its trucks here.
  const trucks = useCollection(path && partners.length ? `${path}/trucks` : null, toTruck, { order: 'createdAt', descending: true }).data;
  const isCity = (id: string) => !id || !cityDocs.data || cityDocs.data.some((city) => city.id === id);
  const oldCity = !isCity(business.data?.cityId ?? '') || [people, workshops, warehouses].some((query) => query.data?.some((item) => !isCity(item.cityId)));
  const mayConvert = staff.data?.role === 'Owner' && !isNew;
  const converting = useConversion(bid, user.uid, mayConvert && oldCity, mayConvert && Boolean(warehouses.data?.some((w) => !w.fullCost)));

  const failed = [staff, business, people, workshops, warehouses, cityDocs].find((query) => query.error);
  if (failed || staff.data === null || business.data === null) return <Card className="mx-auto mt-16 max-w-xl space-y-4">
    <p role="alert">{t(failed?.error ?? 'Business unavailable or access removed.')}</p>
    <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
    {switchBusiness && <button className="btn btn-ghost" onClick={switchBusiness}>{t('Switch business')}</button>}
  </Card>;
  const [everybody, makers, stores, places] = [people, workshops, warehouses, cityDocs].map((query) => query.data ?? (isNew ? [] : undefined)) as [Person[]?, Person[]?, Warehouse[]?, Pick<City, 'id' | 'names' | 'hidden'>[]?];
  if (!staff.data || !business.data || !everybody || !makers || !stores || !places || converting) return isNew ? null : <KeepLogo><Opening /></KeepLogo>;

  const { role, permissions, cities: seesCities, warehouseIds } = staff.data;
  const owner = role === 'Owner';
  const names = cityNames(places);
  // A partner's share is his once the buyer has paid. Until the trucks are here nothing of it counts as ready.
  const waiting = trucks && partners.length ? waitingFor(partners, trucks, paidOf(trucks, (id) => everybody.find((p) => p.id === id)?.balance ?? 0)) : undefined;
  const ready = (p: Person): Person => (p.type === 'Partner' ? { ...p, waiting: waiting?.get(p.id) ?? p.balance } : p);
  const everyone = [...everybody.filter((p) => p.type !== 'Workshop').map(ready), ...makers].map((p) => placePerson(p, names, urdu)).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  const everyWarehouse = stores.map((w) => placeWarehouse(w, names, urdu));
  const me = { uid: user.uid, name: staff.data.name || profile.name, login: profile.login, role };
  // None ticked, or none of them left: all of them.
  const own = owner || !everyWarehouse.some((w) => warehouseIds.includes(w.id)) ? null : warehouseIds;
  const sees = (id: string) => !own || own.includes(id);
  const workspace: Workspace = {
    base, business: business.data, settingUp: owner && !business.data.setupDone, me, can: (permission) => owner || permissions.includes(permission), everyone,
    people: owner ? everyone : inCities(everyone, seesCities), byId: new Map(everyone.map((p) => [p.id, p])), warehouses: everyWarehouse.filter((w) => sees(w.id)), everyWarehouse,
    cities: cityList(places, everyone, everyWarehouse, urdu),
    mine: (entry) => !entry.warehouseId || sees(entry.warehouseId) || (entry.toWarehouseId !== null && sees(entry.toWarehouseId)), switchBusiness, businesses, openBusiness, addBusiness,
    repo: createRepo({ bid, businessName: business.data.name, me, kgPerMunn: business.data.kgPerMunn, insideRate: business.data.insideRate, people: everyone, warehouses: everyWarehouse }),
  };
  return <WorkspaceContext value={workspace}><Ready onReady={onReady} />{children}</WorkspaceContext>;
}
