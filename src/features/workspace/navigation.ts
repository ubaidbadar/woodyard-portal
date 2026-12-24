import { Banknote, BarChart3, Bell, Factory, FileText, House, Menu, Settings2, Users, Warehouse, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';

export interface Destination { to: string; label: string; icon: LucideIcon; needs?: Permission[]; also?: string[] }

/** Pages that are opened from Home. */
export const homePages = ['/stock-in', '/send-truck', '/money-in', '/money-out', '/expense', '/trucks', '/wages', '/slips', '/search', '/waiting'];
/** The tabs of a phone, as in the app: Reports only for someone who may see the business's money. Day book and Reminders open from Home there. */
export const tabs: Destination[] = [{ to: '/', label: 'Home', icon: House }, { to: '/reports', label: 'Reports', icon: BarChart3, needs: ['SeeProfit', 'SeeMoneyTotals'] }, { to: '/more', label: 'More', icon: Menu }];

/** The side menu. `also` are pages that belong to a destination, so it stays marked while they are open. */
export const destinations: Destination[] = [
  { to: '/', label: 'Home', icon: House, also: homePages },
  { to: '/warehouses', label: 'Warehouses', icon: Warehouse, also: ['/move-stock', '/correct-stock'] },
  { to: '/workshops', label: 'Workshops', icon: Factory },
  { to: '/people', label: 'People', icon: Users },
  { to: '/balances', label: 'Balances', icon: Banknote, needs: ['SeeBuyerBalances', 'SeeAdvance'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, needs: ['SeeProfit', 'SeeMoneyTotals'] },
  { to: '/reminders', label: 'Reminders', icon: Bell },
  { to: '/day-book', label: 'Day book', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings2 },
];
export const under = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'));
export const isOpen = (item: Destination, path: string) => under(path, item.to) || Boolean(item.also?.some((to) => under(path, to)));
export const allowed = (list: Destination[], can: (permission: Permission) => boolean) => list.filter((item) => !item.needs || item.needs.some(can));
