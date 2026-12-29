import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { LucideIcon } from 'lucide-react';
import { initials } from '../../data/format';
import type { Person, PersonType } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { Card } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import Loading, { type Shape } from './loading';
import Photo from './photo';
import { Bar, Notice, RowText, SaveButton, SaveEnd, SaveError } from './basics';

export { Bar, Notice, RowText, SaveButton, SaveEnd, SaveError };

export type Tone = 'good' | 'bad' | 'text-accent' | undefined;
export const signTone = (value: number): Tone => (value > 0 ? 'good' : value < 0 ? 'bad' : undefined);

/** White card. Its title stands over it, with a note or a button at the end of the line. */
export function Panel({ title, action, rows, children, className = '' }: { title?: string; action?: ReactNode; /** It holds only list lines, which bring their own space. */ rows?: boolean; children: ReactNode; className?: string }) {
  const card = <Card className={`min-w-0 ${rows ? 'py-1.5!' : ''} ${className}`}>{children}</Card>;
  return title ? <section className="min-w-0 space-y-2"><h2 className="section"><span>{title}</span>{action}</h2>{card}</section> : card;
}

/** The main card of a page: what the number is, the number, and a line under it. `end` stands beside the first line. */
export function Summary({ label, value, unit, note, end, tone = 'text-ink', children }: { label: ReactNode; value: ReactNode; unit?: string; note?: ReactNode; end?: ReactNode; tone?: string; children?: ReactNode }) {
  return <Card className="space-y-3">
    <div className="text-note text-muted">
      <p className="flex items-baseline justify-between gap-3"><span>{label}</span>{end}</p>
      <p className={`amount text-start text-[1.75rem] leading-snug font-extrabold ${tone}`}>{value}{unit && <span className="text-base"> {unit}</span>}</p>
      {note && <p><bdi>{note}</bdi></p>}
    </div>
    {children}
  </Card>;
}

/** Smaller numbers under the main one of a card, beside each other. */
export function Figures({ list, line = 'border-t pt-3' }: { list: readonly (readonly [label: string, value: ReactNode, tone?: string])[]; line?: string }) {
  return <dl className={`grid auto-cols-fr grid-flow-col gap-2 border-line ${line}`}>{list.map(([label, value, tone = 'text-ink']) => <div key={label} className="min-w-0"><dt className="sub">{label}</dt><dd className={`amount text-start text-sm ${tone}`}>{value}</dd></div>)}</dl>;
}

/** Small label over a big number; with `to` it opens the list behind that number. */
export function Metric({ label, value, note, tone, loading, to, small }: { label: string; value: string; note?: string; tone?: Tone; loading?: boolean; to?: string; /** `tight` for big numbers, three in a line. */ small?: boolean | 'tight' }) {
  const inside = <>
    <span className="block text-note font-medium text-muted">{label}</span>
    <span className={`amount mt-0.5 block text-start font-extrabold ${!small ? 'text-xl' : small === 'tight' ? 'text-note' : 'text-row'} ${tone ?? 'text-ink'}`}>{loading ? <span className="skeleton inline-block h-[0.8em] w-28 max-w-full align-middle" /> : value}</span>
    {note && <span className="block text-note text-muted">{note}</span>}
  </>;
  const look = 'grid min-w-0 content-center rounded-card bg-surface py-3.5 shadow-card' + (small ? ' px-3' : ' px-4');
  return to ? <Link to={to} className={`${look} transition-colors hover:bg-tint`}>{inside}</Link> : <div className={look}>{inside}</div>;
}

/** One of the big numbers in a summary card: its label, the number, and a small note. */
export function Figure({ label, value, note, tone = 'text-ink' }: { label: string; value: ReactNode; note?: ReactNode; tone?: string }) {
  return <p className="min-w-0 text-note text-muted">
    <span>{label}</span><b className={`amount block text-start text-figure leading-snug font-extrabold ${tone}`}>{value}</b>{note}
  </p>;
}

/** "Total weight ... 150 munn" lines of a summary, with how it was worked out `under` it. */
export function Line({ label, value, under, strong, tone }: { label: string; value: string; under?: ReactNode; strong?: boolean; tone?: Tone }) {
  const line = <div className={`flex items-baseline justify-between gap-4 ${strong ? 'text-row font-bold text-ink' : 'text-sm'}`}>
    <span className={strong ? '' : 'text-body'}>{label}</span>
    <span className={`amount shrink-0 ${strong ? 'text-lg font-extrabold' : ''} ${tone ?? 'text-ink'}`}>{value}</span>
  </div>;
  return under ? <div>{line}<p className="text-note text-muted"><bdi>{under}</bdi></p></div> : line;
}

/** Each kind of person has its own colour, the same as in the phone app. */
const faceTones: Partial<Record<PersonType, string>> = { Workshop: 'tone-workshop', Buyer: 'tone-buyer', Labourer: 'tone-labour', TruckOwner: 'tone-truck', Driver: 'tone-truck' };

/** Someone's picture, or the first letters of their name. */
export function Face({ name, photo, type, className = '' }: { name: string; photo?: string | null; type?: PersonType; className?: string }) {
  const { base } = useWorkspace();
  return photo ? <Photo base={base} id={photo} alt={name} className={`avatar ${className}`} /> : <span className={`avatar ${type && faceTones[type] || ''} ${className}`} aria-hidden="true">{initials(name)}</span>;
}

/** A person in any list: the face, the name and a smaller line. Its row says what a tap does. */
export const PersonLine = ({ person: p, detail, children }: { person: Person; detail?: ReactNode; children?: ReactNode }) => <><Face name={p.name} photo={p.photo} type={p.type} /><RowText title={p.name} detail={detail}>{children}</RowText></>;

/** The number at the end of a list line, with a small word under it. */
export function EndFigure({ value, note, tone }: { value: string; note?: ReactNode; tone?: Tone }) {
  return <span className="text-end"><span className={`amount block text-sm ${tone ?? 'text-ink'}`}>{value}</span>{note && <span className="sub text-xs">{note}</span>}</span>;
}

export function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
    <span className="icon-tile size-14 text-xl"><Icon aria-hidden="true" /></span>
    <p className="font-bold text-ink">{title}</p>
    {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
    {children}
  </div>;
}

/** Loading, error with "Try again", or the data. */
export function QueryState<T>({ query, shape, children }: { query: FirebaseQuery<T>; shape?: Shape; children: (data: T) => ReactNode }) {
  const { t } = useLanguage();
  if (query.loading) return <Loading shape={shape} />;
  if (query.error) return <Card className="space-y-3">
    <p role="alert" className="text-debit">{t(query.error)}</p>
    <button className="btn btn-outline" onClick={query.refetch}>{t('Try again')}</button>
  </Card>;
  return query.data === undefined ? null : children(query.data);
}
