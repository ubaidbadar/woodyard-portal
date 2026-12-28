import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { useKeepLogoAtStart } from '../start/waiting';
import { BottomBar } from './basics';

const Bone = ({ className }: { className: string }) => <span className={`skeleton ${className}`} />;
const times = (count: number, draw: (n: number) => React.ReactNode) => Array.from({ length: count }, (_, n) => draw(n));

/** List lines as they stand in a card: the picture (not when `plain`), a name with a smaller line, a number at the end. */
const Lines = ({ plain }: { plain?: boolean }) => <>{times(5, (n) => <div key={n} className="row">
  {!plain && <Bone className="size-10 shrink-0 rounded-full" />}
  <div className="flex-1 space-y-2"><Bone className="h-3.5 w-1/2" /><Bone className="h-2.5 w-1/3" /></div>
  <Bone className="h-3.5 w-1/5" />
</div>)}</>;
const Rows = () => <Card className="py-1.5!"><Lines /></Card>;
/** Words at one side, a number at the other, as in a bill. */
const Sums = ({ count }: { count: number }) => <Card className="space-y-4">{times(count, (n) => <div key={n} className="flex items-center justify-between"><Bone className="h-3 w-2/5" /><Bone className="h-3 w-1/5" /></div>)}</Card>;
const Heading = () => <div className="section"><Bone className="h-4 w-28" /></div>;
/** Labels over their numbers, beside each other. */
const Figures = ({ count, look }: { count: number; look: string }) => <div className={`grid gap-3 ${look}`}>{times(count, (n) => <div key={n} className="space-y-2.5"><Bone className="h-3 w-3/5" /><Bone className="h-5 w-4/5" /></div>)}</div>;
/** The main card of a page. */
const Summary = ({ children }: { children?: React.ReactNode }) => <Card className="space-y-3"><Bone className="h-3 w-1/3" /><Bone className="h-7 w-1/2" /><Bone className="h-3 w-2/5" />{children}</Card>;
const ChipRow = () => <div className="flex gap-2 overflow-hidden">{['w-20', 'w-24', 'w-28', 'w-24'].map((width, n) => <Bone key={n} className={`h-11 shrink-0 rounded-pill ${width}`} />)}</div>;
/** Who a stock in or a truck is about, each with the box for its weight. */
const Boxes = () => <>{times(3, (n) => <div key={n} className="flex items-center justify-between py-1"><div className="flex-1 space-y-2"><Bone className="h-3.5 w-1/2" /><Bone className="h-2.5 w-1/3" /></div><Bone className="h-12 w-22 rounded-control" /></div>)}</>;
const Tabs = () => <Bone className="h-11.5 w-full rounded-pill" />;

const shapes = {
  /** Something to choose from, in a form. */
  chips: ChipRow,
  rows: Rows,
  /** Rows inside a card that is there already. */
  lines: () => <Lines />,
  plain: () => <Lines plain />,
  sums: () => <Sums count={6} />,
  /** Stock and Trucks: the totals, the filter, the rows. */
  stocks: () => <div className="view"><Card className="space-y-4"><Figures count={2} look="grid-cols-2" /><Figures count={3} look="grid-cols-3" /></Card><Rows /></div>,
  trucks: () => <div className="view"><Card className="space-y-4"><Figures count={2} look="grid-cols-2" /><Bone className="h-2 w-full rounded-pill" /><Bone className="h-3 w-full" /><Bone className="h-3 w-full" /></Card><ChipRow /><Rows /></div>,
  /** One number and the rows it is made of. */
  total: () => <div className="view"><Summary /><Rows /></div>,
  /** One truck: the bill, the weight, the profit. */
  truck: () => <div className="view"><Summary><Bone className="h-2 w-full rounded-pill" /><Bone className="h-3 w-full" /><Bone className="h-3 w-full" /></Summary><Heading /><Card><Figures count={3} look="grid-cols-3" /></Card><Heading /><Sums count={5} /></div>,
  /** One stock in: its weight, who it came from, what it cost. */
  stock: () => <div className="view"><Summary /><Heading /><Rows /><Heading /><Sums count={4} /></div>,
  photos: () => <div className="grid grid-cols-3 gap-3">{times(12, (n) => <div key={n} className="space-y-2"><Bone className="aspect-square w-full rounded-control" /><Bone className="h-3 w-2/3" /></div>)}</div>,
  /** Tabs with rows under them, more boxes, and the button at the bottom. */
  form: () => <div className="view"><Heading /><Card className="space-y-2.5"><Tabs /><Boxes /></Card><Card className="space-y-3.5"><Bone className="h-12 w-full rounded-control" /><Bone className="h-12 w-full rounded-control" /></Card>
    <BottomBar><Bone className="h-13 w-full rounded-pill" /></BottomBar></div>,
  /** Any page whose code is still on its way: the title line, a number, a list. */
  page: () => <><div className="head"><Bone className="col-3 h-6 w-36" /></div><div className="view"><Summary /><Rows /></div></>,
};
export type Shape = keyof typeof shapes;

/** Grey shapes in the place of what is coming. */
export default function Loading({ shape = 'rows' }: { shape?: Shape }) {
  const { t } = useLanguage();
  useKeepLogoAtStart();
  const Drawn = shapes[shape];
  return <div role="status" aria-label={t('Loading…')} className={shape === 'page' ? '' : 'late'}><div aria-hidden="true"><Drawn /></div></div>;
}
