import { useState } from 'react';
import { LayoutDashboard, Warehouse, Users, BookOpen, Factory, ArrowLeft } from 'lucide-react';
import { Card } from '../../ui';
import useFirebaseDocument from '../../hooks/useFirebaseDocument';
import QueryState from './query_state';
import Dashboard from './dashboard';
import Warehouses from './warehouses';
import People from './people';
import DayBook from './day_book';
import type { Business, BusinessChoice, Staff } from './types';

const pages = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
  { id: 'workshops', label: 'Workshops', icon: Factory },
  { id: 'people', label: 'People', icon: Users },
  { id: 'daybook', label: 'Day book', icon: BookOpen },
] as const;

export default function Workspace({ business, uid, onBack }: { business: BusinessChoice; uid: string; onBack: () => void }) {
  const [page, setPage] = useState<(typeof pages)[number]['id']>('overview');
  const base = 'businesses/' + business.id;
  // Require the actual staff document. The private profile's membership summary is not authorization.
  const membership = useFirebaseDocument<Staff>(base + '/staff/' + uid);
  const allowed = membership.data?.role === 'Owner';
  const details = useFirebaseDocument<Business>(allowed ? base : null);
  return <div className="min-h-dvh bg-canvas">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 sm:px-6">
      <div className="flex min-w-0 items-center gap-2"><img src="/woodyard-logo.png" alt="" className="size-9 shrink-0" /><div className="min-w-0"><p className="font-bold">WoodYard</p><p className="truncate text-sm text-muted">{business.name}</p></div></div>
      <button className="btn btn-ghost" onClick={onBack}><ArrowLeft aria-hidden="true" /> Switch business</button>
    </header>
    <QueryState query={membership}>{member => !member || !allowed ? <main className="mx-auto max-w-xl p-6"><Card className="space-y-3"><h1 className="h3">Access restricted</h1><p>This version of the web portal is currently available to business owners. Staff can continue to use the mobile app.</p><button className="btn btn-outline" onClick={onBack}>Choose another business</button></Card></main> :
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-5 p-4 lg:flex-row lg:p-6">
        <nav aria-label="Business navigation" className="flex shrink-0 gap-1 overflow-x-auto rounded-card bg-surface p-2 lg:sticky lg:top-24 lg:h-fit lg:w-56 lg:flex-col">
          {pages.map(item => <button key={item.id} onClick={() => setPage(item.id)} aria-current={page === item.id ? 'page' : undefined}
            className={`flex items-center gap-3 whitespace-nowrap rounded-control px-3 py-3 text-left text-sm font-medium cursor-pointer ${page === item.id ? 'bg-accent/15 text-ink' : 'text-muted hover:bg-border'}`}>
            <item.icon aria-hidden="true" /> {item.label}
          </button>)}
        </nav>
        <main className="min-w-0 flex-1"><QueryState query={details}>{data => !data || data.ownerUid !== uid
          ? <Card><p role="alert">Business unavailable or access removed.</p></Card>
          : page === 'overview' ? <Dashboard base={base} business={data} />
          : page === 'warehouses' ? <Warehouses base={base} kgPerMunn={data.kgPerMunn && data.kgPerMunn > 0 ? data.kgPerMunn : 40} />
          : page === 'workshops' || page === 'people' ? <People key={page} base={base} workshops={page === 'workshops'} />
          : <DayBook base={base} />}</QueryState></main>
      </div>
    }</QueryState>
  </div>;
}
