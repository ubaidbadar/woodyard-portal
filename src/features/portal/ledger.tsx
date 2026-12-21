import { ArrowLeft } from 'lucide-react';
import { useRecentRecords } from './useFirebaseData';
import QueryState from './query_state';
import PageHeading from './page_heading';
import HistoryList from './history_list';
import type { LedgerLine } from './types';

export default function Ledger({ path, name, onClose }: { path: string; name: string; onClose: () => void }) {
  const query = useRecentRecords<LedgerLine>(path + '/lines');
  return <section className="view" data-direction="forward">
    <button className="btn btn-text text-accent" onClick={onClose}><ArrowLeft aria-hidden="true" /> Back to list</button>
    <PageHeading title={name + ' · Ledger'}>Latest 100 ledger entries</PageHeading>
    <QueryState query={query}>{rows => <HistoryList rows={rows} />}</QueryState>
  </section>;
}
