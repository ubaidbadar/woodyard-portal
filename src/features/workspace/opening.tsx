import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/language';
import { SLOW, TakingLong } from '../start/splash';

const Bone = ({ className }: { className: string }) => <span className={`skeleton block ${className}`} />;
const Line = () => <div className="flex items-center gap-3 border-b border-line py-3 last:border-b-0"><Bone className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Bone className="h-3.5 w-3/4" /><Bone className="h-2.5 w-1/2" /></div><Bone className="h-3.5 w-16" /></div>;

/** Home before its numbers are here: the same header, green card, tiles and list, in grey. */
function HomeShape() {
  return <div className="pane-page">
    <div className="flex min-h-15 items-center gap-3 pb-1"><Bone className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Bone className="h-4.5 w-36" /><Bone className="h-3 w-28" /></div><Bone className="size-6 rounded-full" /><Bone className="ms-4 me-1 size-6 rounded-full" /></div>
    <div className="space-y-3.5">
      <Bone className="h-46 rounded-panel" />
      <div className="grid grid-cols-2 gap-2.5">{[1, 2, 3, 4].map((n) => <div key={n} className="space-y-2.5 rounded-card bg-surface px-4 py-4 shadow-card"><Bone className="h-3 w-20" /><Bone className="h-5 w-24" /></div>)}</div>
      <div className="grid grid-cols-4 gap-2">{[1, 2, 3, 4].map((n) => <div key={n} className="grid aspect-square place-content-center justify-items-center gap-2.5 rounded-card bg-surface shadow-card"><Bone className="size-6 rounded-small" /><Bone className="h-3 w-12" /></div>)}</div>
      <Bone className="h-4 w-16" />
      <div className="rounded-card bg-surface px-4 py-1.5 shadow-card"><Line /><Line /><Line /></div>
    </div>
  </div>;
}
function ListShape() {
  return <div className="pane-page">
    <div className="flex min-h-15 items-center pb-1"><Bone className="h-5.5 w-32" /></div>
    <div className="space-y-3.5"><div className="space-y-3 rounded-card bg-surface px-4 py-3.5 shadow-card"><Bone className="h-3 w-1/3" /><Bone className="h-7 w-1/2" /><Bone className="h-3 w-2/5" /></div><div className="rounded-card bg-surface px-4 py-1.5 shadow-card"><Line /><Line /><Line /><Line /></div></div>
  </div>;
}

/** What a login shows while the business opens: Home taking shape, the bar where it will be and, on a wide window, the page beside it. The sizes are those of shell.tsx. */
export default function Opening() {
  const { t } = useLanguage();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setSlow(true), SLOW); return () => window.clearTimeout(timer); }, []);
  return <div role="status" aria-label={t('Loading…')}>{slow && <div className="fixed inset-0 z-30"><TakingLong /></div>}<div aria-hidden="true" className="panes">
    <div className="pane pane-side"><HomeShape />
      <div className="foot flex items-center gap-3 px-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))]"><div className="dock"><Bone className="flex-[1.8] rounded-pill" /><span className="flex-1" /><span className="flex-1" /></div><Bone className="size-16 rounded-full" /></div>
    </div>
    <div className="pane hidden wide:block"><ListShape /></div>
  </div></div>;
}
