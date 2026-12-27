import { munn, rs } from '../../data/format';
import type { Owners, StockSum } from '../../data/lots';
import { useLanguage } from '../../i18n/language';
import SplitBar, { Dot } from '../shared/split_bar';
import { useWorkspace } from '../workspace/workspace';

/** What is in stock now: how much is only yours and how much is shared, with what it cost. White and amber, as green would not show on the banner. */
export default function BannerOwners({ owners }: { owners: Owners }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const part = (label: string, look: string, { kg, cost }: StockSum) => <p className="min-w-0 text-sm">
    <span className="block truncate"><Dot look={look} />{t(label)}</span>
    <span className="amount block text-start text-lg">{munn(kg)} {t('munn')}</span>
    {can('SeeMoneyTotals') && <span className="amount block text-start text-[0.8125rem] font-medium">{rs(cost)}</span>}
  </p>;
  return <div className="mt-4 space-y-3">
    <SplitBar className="bg-on-accent/15" parts={[['bg-on-accent', owners.mine.kg], ['bg-shared', owners.shared.kg]]} />
    <div className="grid grid-cols-2 gap-2">{part('Only mine', 'bg-on-accent', owners.mine)}{part('Partnership', 'bg-shared', owners.shared)}</div>
  </div>;
}
