import { createContext, use } from 'react';
import type { Location } from 'react-router';
import type { Workspace } from './workspace';
import { lists, tabs, under } from './navigation';

/** A window this wide shows two panes: the app on the left and what you open beside it. The same number as `--breakpoint-wide`. */
export const WIDE = 900;

export interface Pane {
  /** `side` and `main` stand beside each other; `one` is the whole window, as on a phone. */
  kind: 'side' | 'main' | 'one';
  /** The page that is open, for the list to mark its row. */
  open: string;
  /** The tab the list on the left belongs to; its back arrow goes there. */
  up: string;
  /** The open page belongs to the list beside it, so it needs no way back. */
  still: boolean;
}
export const PaneContext = createContext<Pane>({ kind: 'one', open: '', up: '/', still: false });
export const usePane = () => use(PaneContext);

const isTab = (path: string) => tabs.some((tab) => tab.to === path);
/** Pages that belong on the left: the tabs and the lists. */
export const isSide = (path: string) => isTab(path) || lists.includes(path);

/** What the left pane keeps showing, and the tab above it. */
export interface Side { at: Location; tab: string }
const place = (pathname: string): Location => ({ pathname, search: '', hash: '', state: null, key: 'default' }) as Location;

/** The left pane after going to `to`: a list takes it over, a page of a list brings that list, anything else leaves it. */
export function follow(side: Side | null, to: Location): Side {
  const list = isSide(to.pathname) ? to.pathname : lists.find((path) => under(to.pathname, path)) ?? side?.at.pathname ?? '/';
  const tab = isTab(list) ? list : side?.tab ?? '/more';
  const same = side?.at.pathname === list && side.tab === tab && (list !== to.pathname || side.at.search === to.search);
  return same ? side : { at: list === to.pathname ? to : place(list), tab };
}

/** With only a list open, the right pane shows its first item, or today. */
export function firstOf(list: string, { people, warehouses, me }: Pick<Workspace, 'people' | 'warehouses' | 'me'>): Location {
  const item = list === '/warehouses' ? warehouses[0] : list === '/workshops' ? people.find((p) => p.type === 'Workshop') : list === '/people' ? people.find((p) => p.type !== 'Workshop') : undefined;
  if (item) return place(`${list}/${item.id}`);
  if (list === '/settings') return place(me.role === 'Owner' ? '/settings/business' : '/settings/account');
  return place(list === '/reports' ? '/reports/stock' : '/day-book');
}

/** One step below a list: `/people/ali`, but not the form of a new one. */
export const isItem = (path: string) => lists.some((list) => under(path, list)) && path.split('/').length === 3 && !path.endsWith('/new');
