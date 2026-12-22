import { Card } from '../../ui';

type Shape = 'rows' | 'metric' | 'cards' | 'start';

export default function Loading({ shape = 'rows' }: { shape?: Shape }) {
  const rows = <Card className="space-y-6" aria-hidden="true">
    {[1, 2, 3, 4].map(n => <div key={n} className="flex items-center gap-3">
      <span className="skeleton size-10" />
      <div className="flex-1 space-y-2"><span className="skeleton h-3 w-1/2" /><span className="skeleton h-2 w-1/3" /></div>
      <span className="skeleton h-4 w-1/5" />
    </div>)}
  </Card>;
  const metric = <Card className="min-h-44 space-y-5" aria-hidden="true">
    <span className="skeleton size-10" /><span className="skeleton h-3 w-1/3" /><span className="skeleton h-6 w-2/3" />
  </Card>;
  return <div role="status" aria-label="Loading records" className={shape === 'start' ? 'mx-auto max-w-xl space-y-6 p-5 pt-16' : ''}>
    {shape === 'start' && <span className="skeleton h-8 w-3/5" />}
    {shape === 'cards' ? <div className="grid gap-4 tab:grid-cols-3">{metric}{metric}{metric}</div> : shape === 'metric' ? metric : rows}
  </div>;
}
