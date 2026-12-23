import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ArrowLeft, Ellipsis, Plus, Search } from 'lucide-react';
import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu } from '../../ui';
import { extras } from '../workspace/navigation';
import NewEntry from '../workspace/new_entry';
import { BusinessMark } from '../workspace/shell';
import { useWorkspace } from '../workspace/workspace';
import LanguageTabs from './language_tabs';

function SearchBox() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  return <form role="search" className="relative hidden w-56 tab:block desk:w-64" onSubmit={(event) => { event.preventDefault(); void navigate('/search?q=' + encodeURIComponent(text.trim())); }}>
    <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-muted" />
    <input id="top-search" type="search" aria-label={t('Search')} aria-keyshortcuts="/" placeholder={t('Search people, trucks, slips')} value={text} onChange={(event) => setText(event.target.value)}
      className="h-12 w-full rounded-pill border border-border bg-surface ps-11 pe-4 text-sm text-ink outline-hidden placeholder:text-subtle focus:border-action" />
  </form>;
}

interface PageProps {
  title: string;
  /** Shown instead on a phone, where a list and its details are separate pages. */
  phoneTitle?: string;
  subtitle?: string;
  /** Where the back arrow goes; true returns to the page before. */
  back?: string | true;
  /** The back arrow is only for the phone. */
  phoneBack?: boolean;
  /** Home on a phone shows the business mark beside its name. */
  home?: boolean;
  /** Entry forms leave out the "New entry" button. */
  plain?: boolean;
  /** Extra buttons in the header, such as Share. */
  actions?: ReactNode;
  children: ReactNode;
}

/** Title and tools on top, then the page. The tools sit above the title on a tablet and beside it elsewhere. */
export default function Page({ title, phoneTitle, subtitle, back, phoneBack, home, plain, actions, children }: PageProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  // The first page of this visit has nothing of ours behind it.
  const arrived = useLocation().key === 'default';
  const { business, switchBusiness } = useWorkspace();
  useEffect(() => { document.title = `${title} · ${business.name}`; }, [title, business.name]);
  const more = [
    ...extras.map((item) => ({ label: t(item.label), icon: item.icon, onClick: () => void navigate(item.to) })),
    ...(switchBusiness ? [{ label: t('Switch business'), onClick: switchBusiness }] : []),
    { label: t('Log out'), onClick: () => void logout(), danger: true },
  ];
  return <>
    <header className="mb-4 flex items-center gap-2.5 tab:flex-wrap desk:mb-5 desk:flex-nowrap">
      <div className="flex min-w-0 flex-1 items-center gap-3 tab:order-last tab:basis-full desk:order-none desk:basis-0">
        {home && <span className="tab:hidden"><BusinessMark className="size-10 text-sm" /></span>}
        {back && <button type="button" className={`btn btn-outline btn-icon shrink-0 ${phoneBack ? 'tab:hidden' : ''}`} aria-label={t('Back')}
          onClick={() => { if (back !== true) void navigate(back); else if (!arrived) void navigate(-1); else void navigate('/'); }}><ArrowLeft aria-hidden="true" className="flip" /></button>}
        <div className="min-w-0">
          <h1 className="text-xl leading-snug tab:text-[1.625rem]">{phoneTitle ? <><span className="tab:hidden">{phoneTitle}</span><span className="max-tab:hidden">{title}</span></> : title}</h1>
          {subtitle && <p className={`text-[0.8125rem] leading-snug text-muted tab:text-sm ${phoneTitle ? 'max-tab:hidden' : ''}`}><bdi>{subtitle}</bdi></p>}
        </div>
      </div>
      <SearchBox />
      <span className="hidden flex-1 tab:block desk:hidden" />
      {actions}
      <span className="hidden tab:block"><LanguageTabs /></span>
      {!plain && <span className="hidden tab:block"><NewEntry component={({ open }) => <button className="btn btn-primary" onClick={open}><Plus aria-hidden="true" />{t('New entry')}</button>} /></span>}
      <Link to="/search" className="btn btn-outline btn-icon shrink-0 tab:hidden" aria-label={t('Search')}><Search aria-hidden="true" /></Link>
      <DropdownMenu items={more} trigger={<button type="button" className="btn btn-outline btn-icon shrink-0" aria-label={t('More')}><Ellipsis aria-hidden="true" /></button>} />
    </header>
    <div className="view">{children}</div>
  </>;
}
