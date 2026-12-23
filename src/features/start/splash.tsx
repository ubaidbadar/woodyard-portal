import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';
import { hasStarted, markStarted, useKeepLogo, useWaiting } from './waiting';

export const SLOW = 8000;
/** Two waits one after the other are one wait: the logo only leaves when nothing asks for it for a moment. */
const SETTLE = 60;
const FADE = 200;

/** Put where something big is still opening. On arrival that keeps the logo; later, such as after a login, the grey shape in `children` shows. */
export default function KeepLogo({ children }: { children?: ReactNode }) {
  const [arriving] = useState(() => !hasStarted());
  useKeepLogo(arriving);
  return arriving ? null : children;
}

/** After some seconds: a way out for someone with bad internet. */
export function TakingLong() {
  const { t } = useLanguage();
  return <div className="absolute inset-x-5 bottom-10 z-10 mx-auto max-w-md space-y-3 rounded-card bg-surface p-4 text-center shadow-lg animate-arrive">
    <p className="text-sm text-muted">{t('This is taking long. Check your internet connection and try again.')}</p>
    <div className="flex justify-center gap-2">
      <button className="btn btn-outline" onClick={() => window.location.reload()}>{t('Try again')}</button>
      <button className="btn btn-ghost bad hover:text-debit" onClick={() => void logout()}>{t('Log out')}</button>
    </div>
  </div>;
}

/** The logo in the middle, from the first moment until the page behind it is complete. */
export function Splash() {
  const waiting = useWaiting();
  const [stage, setStage] = useState<'shown' | 'leaving' | 'gone'>('shown');
  const [slow, setSlow] = useState(false);
  const { t } = useLanguage();
  if (waiting && stage !== 'shown') setStage('shown');
  if (!waiting && slow) setSlow(false);

  // Takes over from the picture in index.html, which looks the same.
  useLayoutEffect(() => { document.getElementById('splash')?.remove(); }, []);
  useEffect(() => {
    if (waiting) {
      const timer = window.setTimeout(() => setSlow(true), SLOW);
      return () => window.clearTimeout(timer);
    }
    if (stage === 'gone') return;
    const timer = window.setTimeout(() => { markStarted(); setStage(stage === 'shown' ? 'leaving' : 'gone'); }, stage === 'shown' ? SETTLE : FADE);
    return () => window.clearTimeout(timer);
  }, [waiting, stage]);

  if (stage === 'gone') return null;
  return <div className={`splash ${stage === 'leaving' ? 'pointer-events-none opacity-0' : ''}`} role="status" aria-label={t('Loading…')}>
    <img src="/logo.svg" alt="WoodYard" />
    {slow && <TakingLong />}
  </div>;
}
