import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { loginGoogle } from '../../auth';
import { showGoogle } from '../../auth/google';
import { loginGoogleToken } from '../../auth/session';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { SaveButton, SaveError } from '../shared/basics';

/**
 * One button that always works. Once Google is ready its own, invisible button lies on top and takes the click, because
 * only that one opens the account dialog at the top of the screen; until then ours opens Google's window.
 */
export default function GoogleButton({ label = 'Continue with Google', disabled }: { label?: string; disabled?: boolean }) {
  const { t } = useLanguage();
  const saving = useSave();
  const { busy, save } = saving;
  const [ready, setReady] = useState(false);
  const place = useRef<HTMLDivElement>(null);
  const chosen = useEffectEvent((idToken: string) => void save(() => loginGoogleToken(idToken)));
  useEffect(() => showGoogle(place.current!, (idToken) => chosen(idToken), () => setReady(true)), []);
  const off = disabled || busy;
  return <>
    <div className="relative">
      <SaveButton form={saving} type="button" className="btn btn-outline btn-large" off={disabled} onClick={() => save(loginGoogle)}>
        <img src="/google.svg" alt="" className="size-5" />{t(label)}
      </SaveButton>
      <div ref={place} aria-hidden="true" className={`absolute inset-0 origin-top scale-y-130 overflow-hidden opacity-0 ${ready && !off ? 'cursor-pointer' : 'pointer-events-none'}`} />
    </div>
    <SaveError form={saving} />
  </>;
}

export function Or() {
  const { t } = useLanguage();
  return <p className="flex items-center gap-3 text-[0.8125rem] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">{t('or')}</p>;
}
