import { Warehouse as WarehouseIcon } from 'lucide-react';
import { kg, munn } from './format';
import type { Warehouse } from './types';
import RecordList from './record_list';

export default function WarehouseList({ rows, kgPerMunn }: { rows: (Warehouse & { id: string })[]; kgPerMunn: number }) {
  return <RecordList rows={rows} empty="No warehouses yet. Add one in the mobile app.">{row =>
    <div className="record-row">
      <span className="icon-tile"><WarehouseIcon aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{row.name || 'Warehouse'}</p>
        <p className="row-detail">{[row.city, row.inCharge && 'In charge: ' + row.inCharge].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="max-w-1/2 text-end">
        <p className="amount text-ink">{munn(row.stockKg, kgPerMunn)}</p>
        <p className="row-detail tabular-nums">{kg(row.stockKg)}</p>
      </div>
    </div>}
  </RecordList>;
}
