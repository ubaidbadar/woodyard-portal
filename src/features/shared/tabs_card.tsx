import type { ReactNode } from 'react';
import { Card, SegmentedControl } from '../../ui';

interface TabsCardProps<T extends string> { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (value: T) => void; children: ReactNode }

/** A card with its tabs on top and, under them, the lines they change. */
export default function TabsCard<T extends string>({ label, options, value, onChange, children }: TabsCardProps<T>) {
  return <Card padding="none">
    {options.length > 1 && <div className="p-2.5 pb-0"><SegmentedControl tone="inset" aria-label={label} options={options} value={value} onChange={onChange} /></div>}
    <div className="px-4 py-1.5">{children}</div>
  </Card>;
}
