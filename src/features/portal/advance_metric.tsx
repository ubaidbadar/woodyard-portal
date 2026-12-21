import { Factory } from 'lucide-react';
import { useDirectory } from './useFirebaseData';
import { money, advanceLeft, countLabel } from './format';
import Metric from './metric';
import QueryState from './query_state';

export default function AdvanceMetric({ base }: { base: string }) {
  const workshops = useDirectory(base + '/workshops');
  return <QueryState query={workshops} shape="metric">{rows =>
    <Metric label="Advance left" icon={Factory}
      value={money(rows.reduce((sum, row) => sum + Math.max(0, advanceLeft(row)), 0))}>
      Across {countLabel(rows.length, 'workshop')}
    </Metric>}
  </QueryState>;
}
