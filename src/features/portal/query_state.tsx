import type { ReactNode } from 'react';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { Card } from '../../ui';

export default function QueryState<T>({ query, children }: { query: FirebaseQuery<T>; children: (data: T) => ReactNode }) {
  if (query.loading) return <Card><p role="status" className="text-muted">Loading records…</p></Card>;
  if (query.error) return <Card className="space-y-3"><p role="alert" className="text-danger-600">{query.error}</p><button className="btn btn-outline" onClick={query.refetch}>Try again</button></Card>;
  if (query.data === undefined) return null;
  return children(query.data);
}
