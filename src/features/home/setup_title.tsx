import { useLanguage } from '../../i18n/language';

const STEPS = 4;

/** Bars, "Step 2 of 4", and what this step asks. */
export default function SetupTitle({ step, title, hint }: { step: number; title: string; hint: string }) {
  const { t } = useLanguage();
  return <div>
    <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 rounded-pill ${i < step ? 'bg-action' : 'bg-border'}`} />)}</div>
    <p className="mt-3 text-sm text-muted">{t(`Step ${step} of ${STEPS}`)}</p>
    <h1 className="text-2xl">{t(title)}</h1>
    <p className="mt-1 text-muted">{t(hint)}</p>
  </div>;
}
