import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ChevronLeft, Search } from 'lucide-react';
import useBack from '../../hooks/useBack';
import { useLanguage } from '../../i18n/language';
import type { DropdownMenuItem } from '../../ui';
import { tabs } from '../workspace/navigation';
import { usePane } from '../workspace/panes';
import { useWorkspace } from '../workspace/workspace';
import MoreMenu from './more_menu';
import SearchField from './search_field';

interface PageProps {
  title: string;
  /** Stands on top instead of the title, which then only names the browser tab. */
  heading?: string;
  subtitle?: ReactNode;
  /** A picture before the title: the business, a person, a warehouse. */
  lead?: ReactNode;
  /** Where the back arrow goes when there is no page before this one. */
  back?: string | true;
  /** A search icon on the top line; it opens the box there. */
  search?: { text: string; onText: (text: string) => void; placeholder: string };
  /** Stands before the icons: the days a list is about. */
  before?: ReactNode;
  /** Icon buttons, or a form's date and warehouse, at the end of the top line. */
  actions?: ReactNode;
  /** What the three dots hold on this page. */
  menu?: (DropdownMenuItem | false | null | undefined)[];
  children: ReactNode;
}

/** The app's top bar, then the page. */
export default function Page({ title, heading = title, subtitle, lead, back = true, search, before, actions, menu = [], children }: PageProps) {
  const { t } = useLanguage();
  const goBack = useBack(back);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { business } = useWorkspace();
  const pane = usePane();
  const side = pane.kind === 'side';
  useEffect(() => { if (!side) document.title = `${title} · ${business.name}`; }, [title, business.name, side]);
  // The three tabs have nowhere to go back to, nor does a page beside the list it came from.
  const arrow = !tabs.some((tab) => tab.to === pathname) && !(pane.kind === 'main' && pane.still);
  const more = menu.filter((item) => !!item);
  const [searching, setSearching] = useState(Boolean(search?.text));
  const backButton = (label: string, onClick: () => void) => <button type="button" className="btn btn-icon -ms-3 -me-3 shrink-0 text-ink" aria-label={t(label)} onClick={onClick}><ChevronLeft aria-hidden="true" className="flip" /></button>;
  return <>
    {search && searching ? <header className="flex min-h-15 items-center gap-3 pb-1">
      {backButton('Close search', () => { search.onText(''); setSearching(false); })}
      <div className="min-w-0 flex-1"><SearchField {...search} value={search.text} autoFocus /></div>
    </header> : <header className="flex min-h-15 items-center gap-3 pb-1">
      {arrow && backButton('Back', side ? () => void navigate(pane.up) : goBack)}
      {lead}
      <div className="min-w-0 flex-1">
        <h1 className={`leading-tight rtl:leading-relaxed ${lead ? 'text-lg' : 'text-[1.375rem]'}`}>{heading}</h1>
        {subtitle && <p className="text-[0.8125rem] text-muted"><bdi>{subtitle}</bdi></p>}
      </div>
      {(search || before || actions || more.length > 0) && <div className="ms-auto -me-3 flex shrink-0 items-center text-sm">
        {before}
        {search && <button type="button" className="btn btn-icon head-icon" aria-label={t('Search')} title={t('Search')} onClick={() => setSearching(true)}><Search aria-hidden="true" /></button>}
        {actions}{more.length > 0 && <MoreMenu items={more} />}
      </div>}
    </header>}
    <div className="view">{children}</div>
  </>;
}
