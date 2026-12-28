import { ONLY_MINE } from '../../data/truck_money';
import { useLanguage } from '../../i18n/language';
import { Chips, SegmentedControl } from '../../ui';
import { Group } from '../shared/fields';
import { isCollector, usePeople } from '../workspace/workspace';

/** Two are tabs; more partners than one need the room of chips. */
export function WhoseTabs(props: { label: string; options: readonly (readonly [string, string])[]; value: string; onChange: (chosen: string) => void }) {
  const { label, ...rest } = props;
  return props.options.length > 2 ? <Chips {...props} /> : <SegmentedControl aria-label={label} {...rest} />;
}

interface WhoseProfitProps {
  /** The partner who shares it, or ONLY_MINE. */
  value: string;
  /** The one it is saved with, or usually is, and his percentage of it. */
  partner: string;
  percent?: number;
  onChange: (chosen: string) => void;
}

/** One purchase is shared with a partner who collects, or it is only yours. */
export default function WhoseProfit({ value, partner, percent, onChange }: WhoseProfitProps) {
  const { t } = useLanguage();
  const label = t('Profit of this purchase');
  const partners = usePeople(isCollector).map((p) => [p.id, `${p.id === partner && percent ? percent : p.sharePercent}% ${t('with')} ${p.name}`] as const);
  return <Group label={label}><WhoseTabs label={label} options={[...partners, [ONLY_MINE, t('Only mine')]]} value={value} onChange={onChange} /></Group>;
}
