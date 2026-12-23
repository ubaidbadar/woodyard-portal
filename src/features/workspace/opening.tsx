import { useEffect, useState } from 'react';
import { useLanguage } from '../../i18n/language';
import { SLOW, TakingLong } from '../start/splash';

const Bone = ({ className }: { className: string }) => <span className={`skeleton block ${className}`} />;

/** Home before its numbers are here: the same header, green card, tiles and list, in grey. */
function HomeShape() {
  const list = (className = '') => <div className={`rounded-card bg-surface p-4 shadow-card tab:p-5 ${className}`}><Bone className="h-4 w-20" />{[1, 2, 3].map((n) => <div key={n} className="flex items-center justify-between border-b border-line py-4 last:border-b-0"><div className="w-1/2 space-y-2"><Bone className="h-3.5 w-3/4" /><Bone className="h-2.5 w-1/2" /></div><Bone className="h-3.5 w-20" /></div>)}</div>;
  return <>
    <div className="flex min-h-15 items-center gap-3 pb-1 tab:mb-4 tab:min-h-0 tab:flex-wrap tab:justify-between tab:pb-0 desk:mb-5 desk:flex-nowrap">
      <Bone className="size-9 rounded-full tab:hidden" />
      <div className="flex-1 space-y-2 tab:order-last tab:mt-1 tab:basis-full desk:order-none desk:mt-0 desk:basis-0"><Bone className="h-5 w-36 tab:h-7" /><Bone className="h-3 w-28 tab:h-4" /></div>
      <Bone className="hidden h-12 w-56 rounded-pill tab:block" /><Bone className="size-10 rounded-full tab:h-12 tab:w-56" />
    </div>
    <div className="space-y-3 tab:space-y-4">
      <div className="grid gap-3 tab:gap-4 desk:grid-cols-[1.35fr_1fr]">
        <Bone className="h-50 rounded-panel tab:h-52" />
        <div className="grid grid-cols-2 gap-2.5 tab:gap-3">{[1, 2, 3, 4].map((n) => <div key={n} className="grid min-h-19 content-center gap-2.5 rounded-card bg-surface px-4 shadow-card"><Bone className="h-3 w-20" /><Bone className="h-5 w-24" /></div>)}</div>
      </div>
      <div className="grid grid-cols-4 gap-2 tab:gap-4">{[1, 2, 3, 4].map((n) => <div key={n} className="grid aspect-square place-content-center justify-items-center gap-2.5 rounded-card bg-surface shadow-card tab:aspect-auto tab:h-13.5 tab:rounded-pill"><Bone className="size-6 rounded-small tab:hidden" /><Bone className="h-3 w-12 tab:w-20" /></div>)}</div>
      <div className="grid items-start gap-3 tab:gap-4 desk:grid-cols-[1.35fr_1fr]">{list()}{list('max-tab:hidden')}</div>
    </div>
  </>;
}

/** What a login shows while the business opens: the menu where it will be, and Home taking shape. The sizes are those of shell.tsx. */
export default function Opening() {
  const { t } = useLanguage();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setSlow(true), SLOW); return () => window.clearTimeout(timer); }, []);
  return <div role="status" aria-label={t('Loading…')}>{slow && <div className="fixed inset-0 z-30"><TakingLong /></div>}<div aria-hidden="true" className="flex min-h-dvh">
    <div className="hidden w-62 shrink-0 flex-col gap-6 border-e border-line bg-surface px-3.5 py-5 desk:flex"><div className="flex items-center gap-3 px-1"><Bone className="size-11" /><Bone className="h-4 w-28" /></div><div className="space-y-6 px-4 pt-2">{[1, 2, 3, 4, 5, 6, 7].map((n) => <Bone key={n} className="h-5 w-32" />)}</div></div>
    <div className="hidden w-24 shrink-0 flex-col items-center gap-7 border-e border-line bg-surface py-4 tab:flex desk:hidden"><Bone className="size-11" />{[1, 2, 3, 4, 5, 6].map((n) => <Bone key={n} className="h-8 w-12" />)}</div>
    <div className="min-w-0 flex-1 px-4 pt-1 tab:px-5 tab:py-5 desk:px-8 desk:py-6"><div className="mx-auto max-w-6xl"><HomeShape /></div></div>
    <div className="fixed inset-x-0 bottom-0 flex gap-3 px-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))] tab:hidden"><div className="dock"><Bone className="flex-[1.8] rounded-pill" /><span className="flex-1" /><span className="flex-1" /></div><Bone className="size-16 rounded-full" /></div>
  </div></div>;
}
