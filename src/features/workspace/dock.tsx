import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Plus } from 'lucide-react';
import useMenuLink from '../../hooks/useMenuLink';
import { useLanguage } from '../../i18n/language';
import { allowed, tabs } from './navigation';
import NewEntry from './new_entry';
import { useWorkspace } from './workspace';

/** The app's floating bar: Home, Stock, Workshops and More, and the round button for a new entry. `at` is the tab we are in. */
export default function Dock({ at }: { at: string }) {
  const { t } = useLanguage();
  const menu = useMenuLink();
  const { can } = useWorkspace();
  const shown = allowed(tabs, can);
  const open = shown.find((tab) => tab.to === at) ?? shown.at(-1)!;
  return <div className="pointer-events-none foot [.pane:has([data-bar])>&]:hidden items-center gap-3 px-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))] *:pointer-events-auto flex">
    <nav aria-label={t('Menu')} className="dock" style={{ '--at': shown.indexOf(open), '--tabs': shown.length } as CSSProperties}>
      {shown.map((tab) => <Link key={tab.to} to={tab.to} onClick={menu(tab.to)} className="dock-link" aria-label={t(tab.label)} aria-current={tab === open ? 'page' : undefined}><tab.icon aria-hidden="true" /><span className="dock-label" aria-hidden="true"><span>{t(tab.label)}</span></span></Link>)}
    </nav>
    <NewEntry button={(props) => <button type="button" className="btn btn-primary btn-icon size-16 shrink-0 shadow-dock [&_.lucide]:size-7" aria-label={t('New entry')} {...props}><Plus aria-hidden="true" /></button>} />
  </div>;
}
