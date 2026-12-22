import { useEffect, useState } from 'react';
import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';
import Loading from './loading';

const SLOW = 8000;

/** The whole app in grey while a logged-in person's business opens: the menu where the menu will be. */
export default function AppLoading() {
  const { t } = useLanguage();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW);
    return () => window.clearTimeout(timer);
  }, []);
  return <div className="flex min-h-dvh">
    <div aria-hidden="true" className="sticky top-0 hidden h-dvh w-24 shrink-0 flex-col items-center gap-6 border-e border-line bg-surface py-5 tab:flex desk:w-62 desk:items-stretch desk:px-5">
      <span className="skeleton size-11" />
      {[1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className="skeleton h-8 w-12 desk:w-3/4" />)}
    </div>
    <main className="min-w-0 flex-1 px-4 pt-4 tab:px-5 tab:py-5 desk:px-8 desk:py-6">
      <div className="mx-auto max-w-6xl space-y-4">
        {slow && <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-4 text-sm">
          <span className="w-full tab:w-auto tab:flex-1">{t('This is taking long. Check your internet connection and try again.')}</span>
          <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
          <button className="btn btn-ghost" onClick={() => void logout()}>{t('Log out')}</button>
        </div>}
        <Loading shape="page" />
      </div>
    </main>
  </div>;
}
