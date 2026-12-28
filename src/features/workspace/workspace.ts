import { createContext, use } from 'react';
import useCollection, { type CollectionOptions } from '../../hooks/useCollection';
import { useLanguage } from '../../i18n/language';
import { rs } from '../../data/format';
import type { Business, City, Entry, Permission, Person, Role, Warehouse } from '../../data/model';
import { toEntry, toLot, toTruck } from '../../data/read';
import { numbered } from '../../data/truck_numbers';
import { entryIn } from '../../data/words';
import type { Repo } from '../../data/repo';
import type { MyBusiness } from '../start/choose_business';

/** The open business: who is looking, what they may see, and the lists almost every page needs. */
export interface Workspace {
  base: string;
  business: Business;
  /** The owner has not finished the first-time setup yet: no menus, only its steps. */
  settingUp: boolean;
  me: { uid: string; name: string; login: string; role: Role };
  can: (permission: Permission) => boolean;
  /** Everyone, for names in records; `people` leaves out cities this person may not see. */
  everyone: Person[];
  people: Person[];
  byId: Map<string, Person>;
  /** The warehouses this person works with; `everyWarehouse` is for names and for sending stock to another one. */
  warehouses: Warehouse[];
  everyWarehouse: Warehouse[];
  /** Every saved city, also the hidden ones. */
  cities: City[];
  /** Leaves out what happened only in warehouses this person does not work with. */
  mine: (entry: Entry) => boolean;
  repo: Repo;
  /** Set when this login works in more than one business. */
  switchBusiness?: () => void;
  /** Every business of this login, to go to another one or add one. */
  businesses: MyBusiness[];
  openBusiness: (id: string) => void;
  addBusiness: () => void;
}
export const WorkspaceContext = createContext<Workspace | null>(null);

export function useWorkspace(): Workspace {
  const workspace = use(WorkspaceContext);
  if (!workspace) throw new Error('Open a business first.');
  return workspace;
}

/**
 * The people of one kind. What a hook gives back React keeps as it is, so a list made from them is only made again when
 * someone changes, not on every tap of a filter beside it.
 */
export function usePeople(of: (p: Person) => boolean): Person[] {
  return useWorkspace().people.filter(of);
}
export const isWorkshop = (p: Person) => p.type === 'Workshop';
export const isLabourer = (p: Person) => p.type === 'Labourer' || p.extraTypes.includes('Labourer');

export const isBuyer = (p: Person) => p.type === 'Buyer' || p.extraTypes.includes('Buyer');
export const isTruckOwner = (p: Person) => p.type === 'TruckOwner';
export const isCollector = (p: Person) => p.partnerRole === 'Collect';
export const isSupplier = (p: Person) => p.partnerRole === 'Supply';

/** The other businesses of the same owner, which stock can be sold to. */
export function useOthersOwned(): MyBusiness[] {
  const { me, businesses, business } = useWorkspace();
  return me.role === 'Owner' ? businesses.filter((b) => b.role === 'Owner' && b.id !== business.id) : [];
}

export const HIDDEN = 'Rs ••••';
/** Rupees when this person may see them, otherwise dots. */
export const moneyFor = (workspace: Workspace, permission: Permission, amount: number, show = rs) => (workspace.can(permission) ? show(amount) : HIDDEN);

/** A live list inside the open business. A null name waits. */
export function useRecords<T>(name: string | null, map: (doc: { id: string }) => T, options?: CollectionOptions) {
  const { base } = useWorkspace();
  return useCollection(name === null ? null : `${base}/${name}`, map, options);
}

/** Every truck with its number, newest saved first. */
export function useTrucks() {
  const query = useRecords('trucks', toTruck, { order: 'createdAt', descending: true });
  return { ...query, data: query.data && numbered(query.data) };
}

/** What is left of every stock in: whose sawdust is in the warehouses. With `wait` nothing is read. */
export const useLots = (wait = false) => useRecords(wait ? null : 'lots', toLot, { where: [['kg', '>', 0]] });

/** Turns saved entries into the words of the chosen language, with everyone's name as it is now. */
export function useEntryWords() {
  const { t } = useLanguage();
  const { byId, everyWarehouse } = useWorkspace();
  return (entry: Entry) => entryIn(entry, { people: byId, warehouses: everyWarehouse, t });
}

/** Live entries. With `wait` nothing is read yet. */
export function useEntries(options: CollectionOptions, wait = false) {
  const words = useEntryWords();
  const query = useRecords(wait ? null : 'entries', toEntry, options);
  return { ...query, data: query.data?.map(words) };
}
