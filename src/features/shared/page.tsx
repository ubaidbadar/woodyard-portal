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
import IconButton from './icon_button';

interface PageProps {
  title: string;
  /** Stands on top instead of the title, which then only names the browser tab. */
  heading?: ReactNode;
  subtitle?: ReactNode;
  /** A picture before the title: the business, a person, a warehouse. */
  lead?: ReactNode;
  /** Where the back arrow goes when there is no page before this one. */
  back?: string | true;
  /** A search icon on the top line; it opens the box there. */
  search?: { text: string; onText: (text: string) => void; placeholder: string; /** The page is only for searching: the box is always open. */ always?: boolean };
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
  // The tabs have nowhere to go back to, nor does a page beside the list it came from.
  const arrow = !tabs.some((tab) => tab.to === pathname) && !(pane.kind === 'main' && pane.still);
  const more = menu.filter((item) => !!item);
  const [searching, setSearching] = useState(Boolean(search?.text || search?.always));
  const backButton = (label: string, onClick: () => void) => <button type="button" className="btn btn-icon head-back" aria-label={t(label)} onClick={onClick}><ChevronLeft aria-hidden="true" className="flip" /></button>;
  const name = <h1 className={`col-3 min-w-0 leading-tight rtl:leading-relaxed ${lead ? 'text-lg' : 'text-figure'}`}>{heading}</h1>;
  // What stands beside the words is in the middle of both lines; the arrow is in the middle of the title.
  const beside = subtitle ? 'row-[1/3]' : 'row-1';
  return <>
    {search && searching ? <header className="flex min-h-15 items-center pb-1">
      {search.always && <h1 className="sr-only">{title}</h1>}
      {search.always ? backButton('Back', goBack) : backButton('Close search', () => { search.onText(''); setSearching(false); })}
      <div className="min-w-0 flex-1"><SearchField placeholder={search.placeholder} value={search.text} onText={search.onText} autoFocus /></div>
    </header> : <header className="head">
      {arrow && backButton('Back', side ? () => void navigate(pane.up) : goBack)}
      {lead && <div className={`col-2 me-3 ${beside}`}>{lead}</div>}
      {name}
      {subtitle && <p className="col-3 text-note text-muted"><bdi>{subtitle}</bdi></p>}
      {(search || before || actions || more.length > 0) && <div className={`head-end ${beside}`}>
        {before}
        {search && <IconButton icon={Search} label={t('Search')} onClick={() => setSearching(true)} />}
        {actions}{more.length > 0 && <MoreMenu items={more} />}
      </div>}
    </header>}
    <div className="view">{children}</div>
  </>;
}
