import { Link } from 'react-router';
import { dayMonth, munn, rs } from '../../data/format';
import { sourceName, type Entry } from '../../data/model';
import { partOf, pickupsOf, stockCost, whoseIs, type Whose } from '../../data/stock_cost';
import { useLanguage } from '../../i18n/language';
import { EndFigure, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { useWorkspace } from '../workspace/workspace';

interface StockRowProps {
  entry: Entry;
  /** The day and the weight have the colour of whose it is. */
  owners: boolean;
  /** Only this part of it counts, so the rows of a tab add up to the card above them. */
  whose: Whose;
  /** The day alone says enough while all rows are of the month on top of the page. */
  month: boolean;
}
const looks: Record<Whose, [tile: string, title: string]> = { Mine: ['', 'text-accent'], Shared: ['tone-workshop', 'text-workshop-ink'], All: ['tone-both', ''] };

/** The day in a circle, the weight and who it came from (the first name and how many more); at the end all it cost, and how much of that was expenses. */
export default function StockRow({ entry: e, owners, whose, month }: StockRowProps) {
  const { t } = useLanguage();
  const { open } = usePane();
  const { byId, can } = useWorkspace();
  const is = whoseIs(e);
  const whole = whose === 'All' || is === whose;
  const { kg, cost } = partOf(e, whose);
  const { other, kg: allKg } = stockCost(e);
  const [first = '', ...others] = [...new Set(pickupsOf(e, whose).map((p) => t(sourceName(p, byId))))];
  const words = !owners ? '' : !whole ? `${t('part of')} ${munn(allKg)} ${t('munn')}` : whose !== 'All' || is === 'Mine' ? '' : t(is === 'Shared' ? 'Partnership' : 'Both');
  const [tile, title] = owners ? looks[whose === 'All' ? is : whose] : ['', ''];
  const [day, name] = t(dayMonth(e.day)).split(' ');
  return <Link to={`/stock-ins/${e.id}`} replace={open.startsWith('/stock-ins/')} className="row" aria-current={open === `/stock-ins/${e.id}` || undefined}>
    <time dateTime={e.day} className={`icon-tile flex-col leading-none font-bold ${month ? 'text-sm' : 'text-base'} ${tile}`}>{day}{month && <span className="text-[0.625rem]">{name}</span>}</time>
    <RowText title={title ? <span className={title}>{munn(kg)} {t('munn')}</span> : `${munn(kg)} ${t('munn')}`} detail={<bdi>{first}{others.length > 0 && ` +${others.length}`}{words && <> · <span className="whitespace-nowrap">{words}</span></>}</bdi>} />
    {can('SeeMoneyTotals') && <EndFigure value={rs(cost)} note={whole && other > 0 && <>{t('Expenses')} <span className="amount font-normal">{rs(other)}</span></>} />}
  </Link>;
}
