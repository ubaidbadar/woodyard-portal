import { BookOpen } from 'lucide-react';
import { Badge } from '../../ui';
import { dayLabel, kg, money } from './format';
import RecordList from './record_list';
import type { Entry, LedgerLine } from './types';

export default function HistoryList({ rows }: { rows: (Entry & LedgerLine & { id: string })[] }) {
  return <RecordList rows={rows} empty="No entries yet.">{row => {
    const amount = row.change ?? row.amount ?? 0;
    const cancelled = row.status === 'Cancelled';
    const tone = cancelled ? 'text-muted line-through' : amount < 0 ? 'text-debit' : amount > 0 ? 'text-credit' : 'text-ink';
    return <div className="record-row">
      <span className="icon-tile max-sm:hidden"><BookOpen aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{row.title || 'Entry'}</p>
        <p className="row-detail">{[dayLabel(row.day), row.time, row.detail].filter(Boolean).join(' · ')}</p>
        {cancelled && <Badge variant="neutral" pill>Cancelled</Badge>}
      </div>
      <div className="max-w-[42%] text-end">
        <p className={`amount ${tone}`}>{money(amount)}</p>
        {Boolean(row.weightKg) && <p className="row-detail tabular-nums">{kg(row.weightKg)}</p>}
      </div>
    </div>;
  }}</RecordList>;
}
