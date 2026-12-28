import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import type { OverlayTrigger } from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import { Group, useUnits, type WeightUnit } from '../shared/fields';
import IconButton from '../shared/icon_button';
import { RowText } from '../shared/parts';
import TabsCard from '../shared/tabs_card';

interface RowsCardProps {
  title: string;
  /** What the "+" at the end of the title adds. */
  add: string;
  /** The list to choose from, opened by what it is given. */
  picker: (component: OverlayTrigger) => ReactNode;
  unit: WeightUnit;
  onUnit: (unit: WeightUnit) => void;
  /** Stands in place of the rows while there are none. */
  empty: [title: string, detail: string] | false;
  children: ReactNode;
}

/** Who a stock in came from or a truck goes to: "+" beside the title, the unit as tabs, and a row for each. */
export default function RowsCard({ title, add, picker, unit, onUnit, empty, children }: RowsCardProps) {
  const { t } = useLanguage();
  return <Group over label={title} action={picker(({ open }) => <IconButton icon={Plus} look="end" label={add} onClick={open} />)}>
    <TabsCard label={t('Weight')} options={useUnits()} value={unit} onChange={onUnit}>
      {empty ? picker(({ open }) => <button type="button" className="row" onClick={open}><RowText title={empty[0]} detail={empty[1]} /></button>) : children}
    </TabsCard>
  </Group>;
}
