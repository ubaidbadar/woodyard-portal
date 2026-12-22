import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';

type Shape = 'rows' | 'metric' | 'cards' | 'page';

const Rows = () => <Card className="space-y-6">
  {[1, 2, 3, 4].map(n => <div key={n} className="flex items-center gap-3">
    <span className="skeleton size-10" />
    <div className="flex-1 space-y-2"><span className="skeleton h-3 w-1/2" /><span className="skeleton h-2 w-1/3" /></div>
    <span className="skeleton h-4 w-1/5" />
  </div>)}
</Card>;
const Metric = () => <Card padding="none" className="space-y-3 px-4 py-4"><span className="skeleton h-3 w-1/2" /><span className="skeleton h-6 w-2/3" /></Card>;
const Cards = () => <div className="grid grid-cols-2 gap-3 desk:grid-cols-4"><Metric /><Metric /><Metric /><Metric /></div>;
/** The title line every page has, then its numbers and its list. */
const PageShape = () => <div className="space-y-4">
  <div className="mb-5 flex items-center gap-3"><span className="skeleton h-8 w-40" /><span className="flex-1" /><span className="skeleton h-11 w-11 rounded-pill tab:w-56" /><span className="skeleton size-11 rounded-pill" /></div>
  <Cards /><Rows />
</div>;

/** Grey shapes in the place of what is coming. */
export default function Loading({ shape = 'rows' }: { shape?: Shape }) {
  const { t } = useLanguage();
  return <div role="status" aria-label={t('Loading…')} className={shape === 'page' ? '' : 'late'}>
    <div aria-hidden="true">{shape === 'page' ? <PageShape /> : shape === 'cards' ? <Cards /> : shape === 'metric' ? <Metric /> : <Rows />}</div>
  </div>;
}
