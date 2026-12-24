import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Bell, ChevronLeft, Plus, Search } from 'lucide-react';
import useBack from '../../hooks/useBack';
import useBreakpoints from '../../hooks/useBreakpoints';
import useOnline from '../../hooks/useOnline';
import { useLanguage } from '../../i18n/language';
import type { DropdownMenuItem } from '../../ui';
import NewEntry from '../workspace/new_entry';
import { BusinessMark } from '../workspace/shell';
import { tabs } from '../workspace/navigation';
import { useWorkspace } from '../workspace/workspace';
import LanguageTabs from './language_tabs';
import MoreMenu from './more_menu';
import ThemeButton from './theme_button';

/** Search in the header; the results are their own page, with the words in the address. */
function SearchBox() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const wide = useBreakpoints().width >= 1100;
  const here = pathname === '/search' ? params.get('q') ?? '' : '';
  const [state, setState] = useState({ here, words: here });
  if (state.here !== here) setState({ here, words: here });
  return <form role="search" className="hidden min-w-0 flex-1 tab:block tab:max-w-80 desk:w-70 desk:flex-none" onSubmit={(event) => { event.preventDefault(); void navigate('/search?q=' + encodeURIComponent(state.words.trim())); }}>
    <label className="flex h-12 items-center gap-2.5 rounded-pill border border-border bg-surface px-4 text-muted focus-within:border-action">
      <Search aria-hidden="true" />
      <input id="top-search" type="search" aria-label={t('Search')} placeholder={t(wide ? 'Search people, trucks, slips' : 'Search')} value={state.words} onChange={(event) => setState({ here, words: event.target.value })}
        className="w-full min-w-0 bg-transparent text-[0.9375rem] text-ink outline-hidden placeholder:text-subtle" />
    </label>
  </form>;
}

interface PageProps {
  title: string;
  subtitle?: string;
  /** Shown instead on a phone, where a list and its details are separate pages. */
  phoneTitle?: string;
  phoneSubtitle?: string;
  /** Where the back arrow goes; true returns to the page before. */
  back?: string | true;
  /** The back arrow is only for the phone. */
  phoneBack?: boolean;
  /** The list and its details are separate on a tablet too. */
  narrow?: boolean;
  /** Home on a phone shows the business mark beside its name. */
  home?: boolean;
  /** Forms and details leave out the "New entry" button. */
  plain?: boolean;
  /** Small choices beside the title, such as a form's date. */
  actions?: ReactNode;
  /** What the three dots hold on this page. */
  menu?: (DropdownMenuItem | false | null | undefined)[];
  children: ReactNode;
}

/** Title and tools on top, then the page. The tools sit above the title on a tablet and beside it elsewhere. */
export default function Page({ title, subtitle, phoneTitle, phoneSubtitle, back, phoneBack, narrow, home, plain, actions, menu = [], children }: PageProps) {
  const { t } = useLanguage();
  const goBack = useBack(back ?? true);
  const { pathname } = useLocation();
  const online = useOnline();
  const { business } = useWorkspace();
  useEffect(() => { document.title = `${title} · ${business.name}`; }, [title, business.name]);
  // On a phone only the three tabs are without a way back.
  const inside = !back && !tabs.some((tab) => tab.to === pathname);
  const more = menu.filter((item) => !!item);
  const under = phoneTitle ? phoneSubtitle : subtitle;
  return <>
    <header className="flex min-h-15 items-center gap-1 pb-1 tab:min-h-0 tab:gap-2 tab:pb-0 tab:mb-4 tab:flex-wrap desk:mb-5 desk:flex-nowrap">
      <div className="flex min-w-0 flex-1 items-center gap-3 tab:order-last tab:mt-1 tab:basis-full desk:order-none desk:mt-0 desk:basis-0">
        {home && <span className="tab:hidden"><BusinessMark className="size-9 rounded-full text-sm" /></span>}
        {(back || inside) && <button type="button" className={`btn btn-icon -ms-3 -me-2 shrink-0 text-ink tab:mx-0 tab:border tab:border-border tab:bg-surface tab:hover:border-action tab:hover:bg-tint ${phoneBack || inside ? (narrow ? 'desk:hidden' : 'tab:hidden') : ''}`} aria-label={t('Back')}
          onClick={goBack}><ChevronLeft aria-hidden="true" className="flip" /></button>}
        <div className="min-w-0">
          <h1 className={`leading-tight ${home ? 'text-xl' : 'text-[1.375rem]'} tab:text-[1.75rem] rtl:leading-relaxed ${actions ? 'whitespace-nowrap' : ''}`}>{phoneTitle ? <><span className={narrow ? 'desk:hidden' : 'tab:hidden'}>{phoneTitle}</span><span className={narrow ? 'max-desk:hidden' : 'max-tab:hidden'}>{title}</span></> : title}</h1>
          {under && <p className="text-[0.8125rem] text-muted tab:hidden"><bdi>{under}</bdi></p>}
          {(subtitle || !online) && <p className="hidden text-sm text-muted tab:block"><bdi>{narrow && phoneTitle ? <><span className="desk:hidden">{phoneSubtitle}</span><span className="max-desk:hidden">{subtitle}</span></> : subtitle}</bdi>{!online && <b className="text-warning-800">{subtitle && ' · '}{t('Offline')}</b>}</p>}
        </div>
        {actions && <div className="ms-auto flex shrink-0 items-center gap-2 text-sm tab:gap-5">{actions}</div>}
      </div>
      <SearchBox />
      <span className="hidden flex-1 tab:block desk:hidden" />
      <span className="hidden items-center gap-2 tab:flex"><LanguageTabs /><ThemeButton /></span>
      {!plain && <span className="hidden tab:block"><NewEntry button={(props) => <button type="button" className="btn btn-primary" {...props}><Plus aria-hidden="true" />{t('New entry')}</button>} /></span>}
      {(!back || phoneBack && !phoneTitle) && <Link to="/search" className="btn btn-icon head-icon tab:hidden" aria-label={t('Search')}><Search aria-hidden="true" /></Link>}
      {home && <Link to="/reminders" className="btn btn-icon head-icon tab:hidden" aria-label={t('Reminders')}><Bell aria-hidden="true" /></Link>}
      {more.length > 0 && <div className={home ? 'max-tab:hidden' : ''}><MoreMenu items={more} /></div>}
    </header>
    <div className="view">{children}</div>
  </>;
}
