import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { useKeepLogoAtStart } from '../start/waiting';

export type Shape = 'chips' | 'rows' | 'lines' | 'table' | 'cards' | 'details' | 'photos' | 'page';

const Rows = () => <Card>
  {[1, 2, 3, 4, 5].map(n => <div key={n} className="row">
    <span className="skeleton size-10 rounded-full" />
    <div className="flex-1 space-y-2"><span className="skeleton h-3.5 w-1/2" /><span className="skeleton h-2.5 w-1/3" /></div>
    <span className="skeleton h-3.5 w-1/5" />
  </div>)}
</Card>;
const Lines = () => <>
  <div className="flex justify-between border-b border-line px-2 pb-3"><span className="skeleton h-3 w-16" /><span className="skeleton h-3 w-16" /></div>
  {[1, 2, 3, 4, 5].map(n => <div key={n} className="flex items-center justify-between border-b border-line px-2 py-4 last:border-b-0"><span className="skeleton h-3.5 w-2/5" /><span className="skeleton h-3.5 w-1/5" /></div>)}
</>;
const Table = () => <Card><Lines /></Card>;
const Metric = () => <Card padding="none" className="space-y-3 px-4 py-4"><span className="skeleton h-3 w-1/2" /><span className="skeleton h-6 w-2/3" /></Card>;
const Cards = () => <div className="grid grid-cols-2 gap-3 desk:grid-cols-4"><Metric /><Metric /><Metric /><Metric /></div>;
const Details = () => <div className="grid items-start gap-4 desk:grid-cols-[1.55fr_1fr]"><div className="space-y-4"><span className="skeleton h-52 w-full rounded-card" /><Rows /></div><Table /></div>;
const Photos = () => <div className="grid grid-cols-3 gap-3 tab:grid-cols-4 desk:grid-cols-6">{Array.from({ length: 12 }, (_, n) => <div key={n} className="space-y-2"><span className="skeleton aspect-square w-full rounded-control" /><span className="skeleton h-3 w-2/3" /></div>)}</div>;
/** The title line every page has, then its numbers and its list. */
const PageShape = () => <div className="space-y-4">
  <div className="mb-5 flex items-center gap-3"><span className="skeleton h-8 w-40" /><span className="flex-1" /><span className="skeleton h-12 w-12 rounded-pill tab:w-56" /><span className="skeleton size-12 rounded-pill" /></div>
  <Cards /><Table />
</div>;
const ChipRow = () => <div className="flex flex-wrap gap-2">{['w-28', 'w-20', 'w-32', 'w-20'].map((width, n) => <span key={n} className={`skeleton h-11 rounded-pill ${width}`} />)}</div>;
const shapes = { chips: ChipRow, rows: Rows, lines: Lines, table: Table, cards: Cards, details: Details, photos: Photos, page: PageShape };

/** Grey shapes in the place of what is coming. */
export default function Loading({ shape = 'rows' }: { shape?: Shape }) {
  const { t } = useLanguage();
  useKeepLogoAtStart();
  const Drawn = shapes[shape];
  return <div role="status" aria-label={t('Loading…')} className={shape === 'page' ? '' : 'late'}><div aria-hidden="true"><Drawn /></div></div>;
}
