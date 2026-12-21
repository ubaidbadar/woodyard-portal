import { LayoutDashboard, Warehouse, Users, BookOpen, Factory } from 'lucide-react';

export const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
  { id: 'workshops', label: 'Workshops', icon: Factory },
  { id: 'people', label: 'People', icon: Users },
  { id: 'daybook', label: 'Day book', icon: BookOpen },
] as const;

export type Page = typeof pages[number]['id'];
