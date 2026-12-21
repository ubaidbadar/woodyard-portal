import type { ComponentProps, ReactNode } from 'react';
import type { FirebaseQuery } from '../../hooks/useFirestore';
import { Card } from '../../ui';
import Loading from '../shared/loading';

interface Props<T> {
  query: FirebaseQuery<T>;
  shape?: ComponentProps<typeof Loading>['shape'];
  children: (data: T) => ReactNode;
}

export default function QueryState<T>({ query, shape, children }: Props<T>) {
  if (query.loading) return <Loading shape={shape} />;
  if (query.error) return <Card className="space-y-3">
    <p role="alert" className="text-debit">{query.error}</p>
    <button className="btn btn-outline" onClick={query.refetch}>Try again</button>
  </Card>;
  return query.data === undefined ? null : children(query.data);
}
