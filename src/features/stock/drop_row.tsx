import type { WeightUnit } from '../shared/fields';
import { useWorkspace } from '../workspace/workspace';
import DropRate from './drop_rate';
import type { DropRow as Row } from './truck_rows';
import WeightRow, { RateText } from './weight_row';

interface Props {
  row: Row;
  name: string;
  unit: WeightUnit;
  added: boolean;
  /** What the row comes to, and what this buyer usually pays. */
  kg: number; rate: number; usual: number;
  onChange: (row: Row) => void;
  onRemove: (row: Row) => void;
}

/** One buyer of a truck; the rate under the name opens on its own. */
export default function DropRow({ row, name, unit, added, kg, rate, usual, onChange, onRemove }: Props) {
  const { can } = useWorkspace();
  return <WeightRow row={row} name={name} unit={unit} added={added} onChange={onChange} onRemove={onRemove}>
    {can('SeeRates') && <DropRate name={name} kg={kg} rate={rate} usual={usual} onDone={(typed) => onChange({ ...row, rate: typed })}
      component={({ open }) => <RateText id={row.id} rate={rate} missing={rate <= 0 && kg > 0} onClick={open} />} />}
  </WeightRow>;
}
