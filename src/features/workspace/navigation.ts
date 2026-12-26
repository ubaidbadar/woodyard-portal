import { Factory, House, Menu, Package, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';

export interface Destination { to: string; label: string; icon: LucideIcon; needs?: Permission[] }

/** The floating bar, as in the app. */
export const tabs: Destination[] = [{ to: '/', label: 'Home', icon: House }, { to: '/stock-ins', label: 'Stock', icon: Package },
  { to: '/workshops', label: 'Workshops', icon: Factory }, { to: '/more', label: 'More', icon: Menu }];
/** Lists that stay on the left of a wide window while one of their items is open. */
export const lists = ['/workshops', '/people', '/warehouses', '/stock-ins', '/reports', '/balances', '/settings'];

export const under = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'));
export const allowed = <T extends { needs?: Permission[] }>(list: T[], can: (permission: Permission) => boolean) => list.filter((item) => !item.needs || item.needs.some(can));
