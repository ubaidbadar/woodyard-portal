import { useEffect, useLayoutEffect, useState } from 'react';
import { logout } from '../../auth';
import { lastPlace } from '../../auth/session';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { createStore, useStore } from '../../utils/store';
import Brand from './brand';
import Loading from './loading';
import SetupFrame from './setup_frame';

const SLOW = 8000;
const waiting = createStore(0);

/**
 * Put where something big is still opening. It draws nothing itself: `LoadingScreen` shows one grey page for all of them,
 * so waiting for the login, then the profile, then the business is one calm picture instead of three.
 */
export default function AppLoading() {
  useLayoutEffect(() => {
    waiting.set((n) => n + 1);
    return () => waiting.set((n) => n - 1);
  }, []);
  return null;
}

export const LoadingScreen = () => (useStore(waiting) > 0 ? <Shape /> : null);

function Shape() {
  const [place] = useState(lastPlace);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW);
    return () => window.clearTimeout(timer);
  }, []);
  return place === 'setup' ? <SetupShape slow={slow} /> : <AppShape slow={slow} />;
}

function Slow() {
  const { t } = useLanguage();
  return <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-4 text-sm">
    <span className="w-full tab:w-auto tab:flex-1">{t('This is taking long. Check your internet connection and try again.')}</span>
    <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
    <button className="btn btn-ghost" onClick={() => void logout()}>{t('Log out')}</button>
  </div>;
}

/** The menu where the menu will be, then the page. */
function AppShape({ slow }: { slow: boolean }) {
  return <div className="flex min-h-dvh">
    <div aria-hidden="true" className="sticky top-0 hidden h-dvh w-24 shrink-0 flex-col items-center gap-6 border-e border-line bg-surface py-5 tab:flex desk:w-62 desk:items-stretch desk:px-5">
      <span className="skeleton size-11" />
      {[1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className="skeleton h-8 w-12 desk:w-3/4" />)}
    </div>
    <main className="min-w-0 flex-1 px-4 pt-4 tab:px-5 tab:py-5 desk:px-8 desk:py-6">
      <div className="mx-auto max-w-6xl space-y-4">{slow && <Slow />}<Loading shape="page" /></div>
    </main>
  </div>;
}

/** An owner in the middle of the setup: the same page with an empty form. */
function SetupShape({ slow }: { slow: boolean }) {
  const { t } = useLanguage();
  return <SetupFrame mark={<Brand />}>
    {slow && <Slow />}
    <div role="status" aria-label={t('Loading…')} className="space-y-4"><div aria-hidden="true" className="space-y-4">
      <div className="space-y-3"><div className="grid grid-cols-4 gap-1.5">{[1, 2, 3, 4].map((n) => <span key={n} className="h-1.5 rounded-pill bg-border" />)}</div>
        <span className="skeleton h-3 w-20" /><span className="skeleton h-7 w-56" /><span className="skeleton h-3 w-72 max-w-full" /></div>
      <Card className="space-y-6">{[1, 2, 3].map((n) => <div key={n} className="space-y-2"><span className="skeleton h-3 w-24" /><span className="skeleton h-12 w-full rounded-control" /></div>)}</Card>
    </div></div>
  </SetupFrame>;
}
