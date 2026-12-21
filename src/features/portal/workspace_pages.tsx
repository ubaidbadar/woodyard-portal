import { useLayoutEffect, useRef } from 'react';
import { pages } from './navigation';
import usePortalNavigation from './usePortalNavigation';
import Dashboard from './dashboard';
import Warehouses from './warehouses';
import People from './people';
import DayBook from './day_book';

export default function WorkspacePages({ base, cash, kgPerMunn }: { base: string; cash?: number; kgPerMunn: number }) {
  const { page, visit, ledger } = usePortalNavigation();
  const region = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    region.current?.focus({ preventScroll: true });
    document.documentElement.scrollTop = 0;
  }, [page, ledger]);

  return <div className="grid items-start gap-7 pb-24 lg:grid-cols-[13.5em_minmax(0,1fr)] lg:pb-0">
    <nav aria-label="Business navigation" className="portal-nav">
      {pages.map(item => <button key={item.id} onClick={() => visit(item.id)}
        aria-current={page === item.id ? 'page' : undefined} className="portal-tab">
        <item.icon aria-hidden="true" /> {item.label}
      </button>)}
    </nav>
    <div ref={region} tabIndex={-1} className="min-w-0 outline-none">
      <div key={page} className="view">
        {page === 'overview' ? <Dashboard base={base} cash={cash} kgPerMunn={kgPerMunn} />
          : page === 'warehouses' ? <Warehouses base={base} kgPerMunn={kgPerMunn} />
          : page === 'workshops' || page === 'people' ? <People base={base} workshops={page === 'workshops'} />
          : <DayBook base={base} />}
      </div>
    </div>
  </div>;
}
