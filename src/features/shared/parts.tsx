import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { initials } from '../../data/format';
import { useLanguage } from '../../i18n/language';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { Card } from '../../ui';
import { useWorkspace } from '../workspace/workspace';
import Loading from './loading';
import Photo from './photo';

export type Tone = 'good' | 'bad' | undefined;
export const signTone = (value: number): Tone => (value > 0 ? 'good' : value < 0 ? 'bad' : undefined);

/** White card with a title line and, on the right, a note or a button. */
export function Panel({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <Card className={`min-w-0 ${className}`}>
    {(title || action) && <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      {title && <h2 className="h5">{title}</h2>}
      {action}
    </div>}
    {children}
  </Card>;
}

/** Small label over a big number. */
export function Metric({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: Tone }) {
  return <Card padding="none" className="min-w-0 px-4 py-3.5">
    <p className="text-[0.8125rem] font-medium text-muted">{label}</p>
    <p className={`amount text-start text-lg font-extrabold tab:text-2xl ${tone ?? 'text-ink'} rtl:text-end`}>{value}</p>
    {note && <p className="text-[0.8125rem] text-muted">{note}</p>}
  </Card>;
}

/** "Total weight ... 150 munn" lines of a summary. */
export function Line({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: Tone }) {
  return <div className={`flex items-baseline justify-between gap-4 ${strong ? 'text-base font-bold text-ink' : 'text-sm'}`}>
    <span className={strong ? '' : 'text-body'}>{label}</span>
    <span className={`amount shrink-0 ${strong ? 'text-lg' : ''} ${tone ?? 'text-ink'}`}>{value}</span>
  </div>;
}

export function Bar({ part }: { part: number }) {
  return <span className="bar" aria-hidden="true"><span style={{ width: `${Math.round(Math.min(1, Math.max(0, part)) * 100)}%` }} /></span>;
}

/** Someone's picture, or the first letters of their name. */
export function Face({ name, photo, className = '' }: { name: string; photo?: string | null; className?: string }) {
  const { base } = useWorkspace();
  return photo ? <Photo base={base} id={photo} alt={name} className={`avatar ${className}`} /> : <span className={`avatar ${className}`} aria-hidden="true">{initials(name)}</span>;
}

export function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
    <span className="icon-tile size-14 text-xl"><Icon aria-hidden="true" /></span>
    <p className="font-bold text-ink">{title}</p>
    {text && <p className="max-w-sm text-sm text-muted">{text}</p>}
    {children}
  </div>;
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'bad' }) {
  return <p role={tone === 'bad' ? 'alert' : 'status'} className={`rounded-control px-4 py-3 text-sm ${tone === 'bad' ? 'bg-danger-50 text-danger-700' : 'bg-tint text-body'}`}>{children}</p>;
}

/** Loading, error with "Try again", or the data. */
export function QueryState<T>({ query, shape, children }: { query: FirebaseQuery<T>; shape?: 'rows' | 'metric' | 'cards'; children: (data: T) => ReactNode }) {
  const { t } = useLanguage();
  if (query.loading) return <Loading shape={shape} />;
  if (query.error) return <Card className="space-y-3">
    <p role="alert" className="text-debit">{t(query.error)}</p>
    <button className="btn btn-outline" onClick={query.refetch}>{t('Try again')}</button>
  </Card>;
  return query.data === undefined ? null : children(query.data);
}
