import { useEffect, useEffectEvent, useSyncExternalStore, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router';
import { Menu, Plus } from 'lucide-react';
import { pendingStore } from '../../data/sync';
import { useLanguage } from '../../i18n/language';
import { BottomSheet } from '../../ui';
import { useStore } from '../../utils/store';
import { Face } from '../shared/parts';
import Photo from '../shared/photo';
import { initials, plural } from '../../data/format';
import { allowed, destinations, extras, isOpen } from './navigation';
import NewEntry from './new_entry';
import { useWorkspace } from './workspace';

const online = (listen: () => void) => {
  window.addEventListener('online', listen);
  window.addEventListener('offline', listen);
  return () => { window.removeEventListener('online', listen); window.removeEventListener('offline', listen); };
};

/** "All saved", "Sending 2", or "Offline": what the server still has to receive. */
export function SyncState({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  const connected = useSyncExternalStore(online, () => navigator.onLine);
  const waiting = useStore(pendingStore);
  const text = !connected ? `${t('Offline')}${waiting ? ` · ${waiting} ${t('waiting')}` : ''}` : waiting ? `${t('Sending')} ${waiting}` : t('All saved');
  return <p role="status" className={`flex items-center gap-2 text-[0.8125rem] font-semibold ${connected ? 'good' : 'text-warning-800'} ${className}`}>
    <span aria-hidden="true" className="size-2 rounded-full bg-current" />{text}
  </p>;
}

export function BusinessMark({ className = 'size-11 text-[0.9375rem]' }: { className?: string }) {
  const { base, business } = useWorkspace();
  return business.logoPhotoId ? <Photo base={base} id={business.logoPhotoId} alt="" className={`shrink-0 rounded-control ${className}`} />
    : <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-control bg-hero-end font-extrabold text-on-accent ${className}`}>{initials(business.name)}</span>;
}

function Sidebar() {
  const { t } = useLanguage();
  const { business, warehouses, me, can } = useWorkspace();
  const { pathname } = useLocation();
  const links = allowed(destinations, can);
  const current = (item: (typeof links)[number]) => (isOpen(item, pathname) ? 'page' as const : undefined);
  return <>
    <aside className="sticky top-0 hidden h-dvh w-62 shrink-0 flex-col gap-6 overflow-y-auto border-e border-line bg-surface px-3.5 py-5 desk:flex">
      <Link to="/" className="flex items-center gap-3 px-1">
        <BusinessMark />
        <span className="min-w-0"><span className="block font-extrabold text-ink">{business.name}</span><span className="sub">{warehouses.length} {t(plural(warehouses.length, 'warehouse'))}</span></span>
      </Link>
      <nav aria-label={t('Menu')} className="flex flex-col gap-1">
        {links.map((item) => <Link key={item.to} to={item.to} className="nav-link" aria-current={current(item)}><item.icon aria-hidden="true" />{t(item.label)}</Link>)}
      </nav>
      <div className="mt-auto space-y-3 px-1">
        <SyncState />
        <Link to="/settings/account" className="flex items-center gap-2.5"><Face name={me.name} /><span className="min-w-0"><span className="block text-sm font-bold text-ink">{me.name}</span><span className="sub">{t(me.role)}</span></span></Link>
      </div>
    </aside>
    <aside className="sticky top-0 hidden h-dvh w-24 shrink-0 flex-col items-center gap-4 overflow-y-auto border-e border-line bg-surface py-4 tab:flex desk:hidden">
      <Link to="/" aria-label={business.name}><BusinessMark /></Link>
      <nav aria-label={t('Menu')} className="flex w-full flex-col gap-1.5">
        {links.map((item) => <Link key={item.to} to={item.to} className="rail-link" aria-current={current(item)}><span><item.icon aria-hidden="true" /></span>{t(item.label)}</Link>)}
      </nav>
    </aside>
  </>;
}

/** Phone: Home, Reports, the page you are on, the full menu, and a round button for a new entry. */
function Dock() {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const { pathname } = useLocation();
  const links = allowed(destinations, can);
  const open = links.find((item) => isOpen(item, pathname));
  // The open page sits last, after Home and Reports.
  const main = links.filter((item) => item.to === '/' || item.to === '/reports');
  const shown = open && !main.includes(open) ? [...main, open] : main;
  return <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] *:pointer-events-auto tab:hidden">
    <nav aria-label={t('Menu')} className="flex min-w-0 flex-1 items-center justify-between rounded-pill bg-surface p-1 shadow-lg">
      {shown.map((item) => <Link key={item.to} to={item.to} className="dock-link" aria-label={t(item.label)} aria-current={item === open ? 'page' : undefined}>
        <item.icon aria-hidden="true" />{item === open && <span className="truncate">{t(item.label)}</span>}
      </Link>)}
      <BottomSheet label={t('Menu')} component={({ open: show }) => <button className="dock-link" aria-label={t('Menu')} onClick={show}><Menu aria-hidden="true" /></button>}>
        {(close) => <nav className="flex flex-col gap-1 pb-4">
          {[...links, ...extras].map((item) => <Link key={item.to} to={item.to} onClick={close} className="nav-link" aria-current={item === open ? 'page' : undefined}><item.icon aria-hidden="true" />{t(item.label)}</Link>)}
          <SyncState className="px-4 pt-3" />
        </nav>}
      </BottomSheet>
    </nav>
    <NewEntry component={({ open: show }) => <button className="btn btn-primary btn-icon size-14 shrink-0 text-lg shadow-lg" aria-label={t('New entry')} onClick={show}><Plus aria-hidden="true" /></button>} />
  </div>;
}

/** Side menu on a computer, icon rail on a tablet, floating bar on a phone. "/" goes to search. */
export default function Shell({ children }: { children: ReactNode }) {
  const { settingUp } = useWorkspace();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (event.key !== '/' || event.ctrlKey || event.metaKey || target.closest('input, textarea, select, [role="dialog"]')) return;
    event.preventDefault();
    const box = document.querySelector<HTMLInputElement>('#top-search');
    if (box?.offsetParent) box.focus();
    else void navigate('/search');
  });
  useEffect(() => {
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  // Back returns to where the list was; the browser remembers that place itself.
  const back = useNavigationType() === 'POP';
  const toTop = useEffectEvent(() => { if (!back) window.scrollTo(0, 0); });
  useEffect(() => { toTop(); }, [pathname]);
  // Entry forms have their own save bar at the bottom of a phone, so the floating bar steps aside.
  const form = /^\/(stock-in|send-truck)$/.test(pathname);
  // The setup steps are a page of their own.
  if (settingUp && pathname === '/') return children;
  return <div className="flex min-h-dvh">
    {!settingUp && <Sidebar />}
    <main className={`min-w-0 flex-1 px-4 pt-4 tab:px-5 tab:py-5 desk:px-8 desk:py-6 ${form ? 'pb-32' : 'pb-28'}`}>
      <div className="mx-auto max-w-6xl">{children}</div>
    </main>
    {!form && !settingUp && <Dock />}
  </div>;
}
