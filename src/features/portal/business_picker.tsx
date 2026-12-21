import { Warehouse, ChevronRight, LogOut } from 'lucide-react';
import { Card, toast } from '../../ui';
import { logout } from '../../auth';
import type { BusinessChoice } from './types';

export default function BusinessPicker({ businesses, onOpen, name }: {
  businesses: BusinessChoice[]; onOpen: (business: BusinessChoice) => void; name: string;
}) {
  return (
    <main className="mx-auto max-w-xl space-y-6 p-5 py-12">
      <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-lg font-bold"><img src="/woodyard-logo.png" alt="" className="size-8" /> WoodYard</span>
        <button className="btn btn-ghost" onClick={() => void logout().catch(() => toast.error("Could not log out. Try again."))}><LogOut aria-hidden="true" /> Log out</button></div>
      <div><h1 className="h2">Choose your business</h1><p className="mt-2 text-muted">{name ? `Welcome, ${name}.` : 'Welcome.'} Open your business to see its records.</p></div>
      {businesses.length === 0 ? <Card><p>No businesses yet. Create your first business in the WoodYard mobile app, then open it here.</p></Card>
        : <div className="space-y-3">{businesses.map((business) =>
          <button key={business.id} onClick={() => onOpen(business)} className="flex w-full items-center gap-4 rounded-card bg-surface p-5 text-left shadow-card hover:bg-border cursor-pointer">
            <span className="grid size-11 place-items-center rounded-control bg-accent/15 text-ink"><Warehouse aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{business.name || 'Business'}</span>
              <span className="block text-sm text-muted">{business.detail || business.role}</span></span><ChevronRight aria-hidden="true" />
          </button>)}</div>}
    </main>
  );
}
