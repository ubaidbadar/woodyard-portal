import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { UserPlus, Users } from 'lucide-react';
import { typeLabel, type Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';
import Page from '../shared/page';
import { EndFigure, Empty, Panel, PersonLine } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { useWorkspace } from '../workspace/workspace';
import { standingOf } from './standing';

interface PersonRowProps {
  person: Person;
  /** Under the name. Without it: what they are, and their city. */
  detail?: string;
  /** Among other workshops: an advance is a green number without words. */
  plain?: boolean;
  open?: boolean;
  replace?: boolean;
  onClick?: () => void;
}

/** One line of a list of people: the name, what they are, and where they stand. */
export function PersonRow({ person: p, detail, plain, open, replace, onClick }: PersonRowProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const standing = standingOf(p, can);
  return <Link to={`/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`} replace={replace} onClick={onClick} className="row" aria-current={open || undefined}>
    <PersonLine person={p} detail={detail ?? [t(typeLabel[p.type]), p.city].filter(Boolean).join(' · ')} />
    {standing && (standing.value ? <EndFigure value={standing.value} tone={standing.tone} note={!(plain && standing.tone === 'good') && t(standing.label)} /> : <span className="sub">{t(standing.label)}</span>)}
  </Link>;
}

interface PeopleListProps {
  title: string;
  base: '/workshops' | '/people';
  add: string;
  search: { text: string; onText: (text: string) => void };
  /** An icon on the top line: the order, or the filters. */
  tool?: ReactNode;
  /** Above the list. */
  children?: ReactNode;
  people: Person[];
  /** Changes when the list is about other people, so it starts at its top again. */
  about: string;
  /** Under a workshop's name. */
  detail?: (person: Person) => string;
  /** Some are hidden: what to say when all of them are, and how to see them again. */
  hidden: false | { title: string; clear: () => void };
  none: string;
}

/** The Workshops page and the People page: search, a way to add one, and the list. */
export default function PeopleList({ title, base, add, search, tool, children, people, about, detail, hidden, none }: PeopleListProps) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { can } = useWorkspace();
  // Coming back from another page, the chosen one may be far down the list.
  const rows = useRef<HTMLDivElement>(null);
  useEffect(() => { rows.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest' }); }, []);
  const isOpen = (p: Person) => open === `${base}/${p.id}`;

  return <Page title={title} back="/more" search={{ ...search, placeholder: t('Name, phone or city') }} actions={<>{tool}{can('EditPeople') && <IconButton icon={UserPlus} to={`${base}/new`} label={add} />}</>}>
    {children}
    {people.length > 0 ? <Panel className="py-1.5!"><div ref={rows}>
      <LongList key={about} items={people} first={Math.max(50, people.findIndex(isOpen) + 1)}>
        {(p) => <PersonRow key={p.id} person={p} detail={detail?.(p)} plain={detail !== undefined} replace={open.startsWith(`${base}/`)} open={isOpen(p)} />}
      </LongList>
    </div></Panel>
      : hidden ? <Empty icon={Users} title={hidden.title} text={t('Try fewer filters or another name.')}><button className="btn btn-outline" onClick={hidden.clear}>{t('Clear filters')}</button></Empty>
        : <Empty icon={Users} title={none}>{can('EditPeople') && <Link to={`${base}/new`} className="btn btn-primary">{add}</Link>}</Empty>}
  </Page>;
}
