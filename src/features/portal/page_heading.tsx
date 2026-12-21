import type { ReactNode } from 'react';

export default function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return <div>
    <h1>{title}</h1>
    {children && <p className="mt-2 text-sm font-medium text-muted">{children}</p>}
  </div>;
}
