import { Link } from 'react-router';
import { ArrowDownToLine } from 'lucide-react';
import { dayMonth, munn, rs } from '../../data/format';
import { sourceName, type Entry } from '../../data/model';
import { partOf, pickupsOf, stockCost, whoseIs, type Whose } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { EndFigure, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { useWorkspace } from '../workspace/workspace';

interface StockRowProps {
  entry: Entry;
  /** The icon and the weight have the colour of whose it is. */
  owners: boolean;
  /** Only this part of it counts, so the rows of a tab add up to the card above them. */
  whose: Whose;
}
const looks: Record<Whose, [icon: string, title: string]> = { Mine: ['', 'text-accent'], Shared: ['tone-workshop', 'text-workshop-ink'], All: ['tone-both', ''] };

/** The weight, the day and who it came from (the first name and how many more); at the end all it cost, and how much of that was expenses. */
export default function StockRow({ entry: e, owners, whose }: StockRowProps) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { byId, can } = useWorkspace();
  const is = whoseIs(e);
  const whole = whose === 'All' || is === whose;
  const { kg, cost } = partOf(e, whose);
  const { other, kg: allKg } = stockCost(e);
  const [first = '', ...others] = [...new Set(pickupsOf(e, whose).map((p) => t(sourceName(p, byId))))];
  const words = !owners ? '' : !whole ? `${t('part of')} ${munn(allKg)} ${t('munn')}` : whose !== 'All' || is === 'Mine' ? '' : t(is === 'Shared' ? 'Partnership' : 'Both');
  const [icon, title] = owners ? looks[whose === 'All' ? is : whose] : ['', ''];
  return <Link to={`/stock-ins/${e.id}`} replace={open.startsWith('/stock-ins/')} className="row" aria-current={open === `/stock-ins/${e.id}` || undefined}>
    <span className={`icon-tile ${icon}`}><ArrowDownToLine aria-hidden="true" /></span>
    <RowText title={title ? <span className={title}>{munn(kg)} {t('munn')}</span> : `${munn(kg)} ${t('munn')}`} detail={<bdi>{dayMonth(e.day)} · {first}{others.length > 0 && ` +${others.length}`}{words && <> · <span className="whitespace-nowrap">{words}</span></>}</bdi>} />
    {can('SeeMoneyTotals') && <EndFigure value={rs(cost)} note={whole && other > 0 && <>{t('Expenses')} <span className="amount font-normal">{rs(other)}</span></>} />}
  </Link>;
}
