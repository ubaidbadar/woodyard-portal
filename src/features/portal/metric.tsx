import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '../../ui';

export default function Metric({ label, value, icon: Icon, featured, children }: {
  label: string; value: string; icon: LucideIcon; featured?: boolean; children: ReactNode;
}) {
  return <Card className={`min-h-44 min-w-0 ${featured ? 'brand-panel stock-panel' : 'text-ink'}`}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-inherit">{label}</h2>
      <span className={featured ? 'icon-tile bg-on-accent/15 text-on-accent' : 'icon-tile'}><Icon aria-hidden="true" /></span>
    </div>
    <p className="amount mt-4 text-2xl font-extrabold">{value}</p>
    <p className={`mt-2 text-sm ${featured ? 'text-on-accent/90' : 'text-muted'}`}>{children}</p>
  </Card>;
}
