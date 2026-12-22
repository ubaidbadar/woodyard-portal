import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';
import LanguageTabs from './language_tabs';

interface SetupFrameProps {
  /** Logo and name, on the left of the top line. */
  mark: ReactNode;
  /** Beside "Log out", such as Skip. */
  action?: ReactNode;
  children: ReactNode;
}

/** The page of every setup step, also while it loads, so nothing moves from one step to the next. */
export default function SetupFrame({ mark, action, children }: SetupFrameProps) {
  const { t } = useLanguage();
  return <main className="min-h-dvh px-4 pt-4 pb-10 tab:px-5 tab:pt-10">
    <div className="mx-auto max-w-xl space-y-4">
      <header className="flex min-h-12 items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3 text-ink">{mark}</div>
        {action}
        <span className="hidden tab:block"><LanguageTabs /></span>
        <button type="button" className="btn btn-ghost btn-icon shrink-0" aria-label={t('Log out')} title={t('Log out')} onClick={() => void logout()}><LogOut aria-hidden="true" className="flip" /></button>
      </header>
      {children}
      <div className="flex justify-center pt-4 tab:hidden"><LanguageTabs /></div>
    </div>
  </main>;
}
