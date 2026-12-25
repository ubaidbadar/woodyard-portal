import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useNavigationType, type Location } from 'react-router';
import useBreakpoints from '../../hooks/useBreakpoints';
import { useLanguage } from '../../i18n/language';
import Dock from './dock';
import { firstOf, follow, isItem, isSide, PaneContext, WIDE } from './panes';
import { useWorkspace } from './workspace';

// Entry forms and the page of a person have their own bar at the bottom, so on a phone the floating bar steps aside.
const hasBar = (path: string) => /^\/(workshops|people)\/[^/]+$|^\/(stock-in|send-truck|money-in|money-out|wages|expense|move-stock|correct-stock)(\/|$)|\/(new|edit)$/.test(path);

/**
 * One layout for every screen: the app. A phone shows one page with the floating bar. A wide window shows the app on the left
 * and, beside it, the page that was opened from it. "/" goes to search.
 */
export default function Shell({ page }: { page: (at: Location) => ReactNode }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { settingUp } = workspace;
  const location = useLocation();
  const { pathname } = location;
  const navigate = useNavigate();
  const wide = useBreakpoints().width >= WIDE && !settingUp;
  const [kept, setSide] = useState(() => follow(null, location));
  const side = follow(kept, location);
  if (side !== kept) setSide(side);
  const alone = wide && isSide(pathname);
  const main = alone ? firstOf(pathname, workspace) : location;

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest('input, textarea, select, [role="dialog"]')) return;
    event.preventDefault();
    void navigate('/search');
  });
  useEffect(() => {
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  // Back returns to where the list was; the browser remembers that place itself.
  const back = useNavigationType() === 'POP';
  const toTop = useEffectEvent(() => { if (!back && !wide) window.scrollTo(0, 0); right.current?.scrollTo?.(0, 0); });
  useEffect(() => { toTop(); }, [main.pathname]);
  useEffect(() => { left.current?.scrollTo?.(0, 0); }, [side.at.pathname]);

  // The setup steps are a page of their own.
  if (pathname.startsWith('/setup')) return page(location);
  const bar = hasBar(main.pathname);
  const pane = { open: main.pathname, up: side.tab, still: alone || isItem(main.pathname) };
  return <div className="panes">
    {wide && <section aria-label={t('Menu')} className="pane pane-side">
      <div ref={left} className="pane-scroll"><div className="pane-page pb-30"><PaneContext value={{ kind: 'side', ...pane }}>{page(side.at)}</PaneContext></div></div>
      <Dock at={side.tab} />
    </section>}
    <main key="main" className="pane">
      <div ref={right} className="pane-scroll"><div className={`pane-page ${bar ? 'pb-32' : wide ? 'pb-8' : 'pb-30'}`}><PaneContext value={{ kind: wide ? 'main' : 'one', ...pane }}>{page(main)}</PaneContext></div></div>
      {!wide && !bar && !settingUp && <Dock at={side.tab} />}
    </main>
  </div>;
}
