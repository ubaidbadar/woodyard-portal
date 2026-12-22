import { BarChart3, Bell, Camera, FileText, House, Settings2, Users, Factory, Wallet, Warehouse, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';

export interface Destination { to: string; label: string; icon: LucideIcon; needs?: Permission[]; also?: string[] }

/** The side menu. `also` are pages that belong to a destination, so it stays marked while they are open. */
export const destinations: Destination[] = [
  { to: '/', label: 'Home', icon: House, also: ['/stock-in', '/send-truck', '/payment', '/expense', '/trucks', '/wages'] },
  { to: '/warehouses', label: 'Warehouses', icon: Warehouse, also: ['/move-stock', '/correct-stock'] },
  { to: '/workshops', label: 'Workshops', icon: Factory },
  { to: '/people', label: 'People', icon: Users },
  { to: '/balances', label: 'Balances', icon: Wallet, needs: ['SeeBuyerBalances', 'SeeAdvance'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, needs: ['SeeProfit', 'SeeMoneyTotals'] },
  { to: '/day-book', label: 'Day book', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings2 },
];
export const extras: Destination[] = [
  { to: '/slips', label: 'Slips and photos', icon: Camera },
  { to: '/reminders', label: 'Reminders', icon: Bell },
];

const under = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'));
export const isOpen = (item: Destination, path: string) => under(path, item.to) || Boolean(item.also?.some((to) => under(path, to)));
export const allowed = (list: Destination[], can: (permission: Permission) => boolean) => list.filter((item) => !item.needs || item.needs.some(can));
