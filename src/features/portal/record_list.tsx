import { useState, type ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { Card } from '../../ui';

interface Props<T> {
  rows: T[];
  empty: string;
  children: (row: T) => ReactNode;
}

const batch = 25;

export default function RecordList<T extends { id: string }>({ rows, empty, children }: Props<T>) {
  const [limit, setLimit] = useState(batch);
  if (!rows.length) return <Card className="grid justify-items-center gap-3 py-10 text-center text-muted">
    <Inbox aria-hidden="true" className="size-[1.8em]" /><p role="status">{empty}</p>
  </Card>;
  return <Card padding="none" className="overflow-hidden">
    <ul className="divide-y divide-line">
      {rows.slice(0, limit).map(row => <li key={row.id}>{children(row)}</li>)}
    </ul>
    {rows.length > limit && <div className="border-t border-line p-3 text-center">
      <button className="btn btn-ghost" onClick={() => setLimit(limit + batch)}>
        Show {Math.min(rows.length - limit, batch)} more
      </button>
    </div>}
  </Card>;
}
