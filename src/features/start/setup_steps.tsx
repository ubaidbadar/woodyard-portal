import { useLanguage } from '../../i18n/language';

const STEPS = 3;

/** Three bars and "Step 2 of 3". */
export default function SetupSteps({ step }: { step: number }) {
  const { t } = useLanguage();
  return <div>
    <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">{Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 rounded-pill ${i < step ? 'bg-action' : 'bg-line'}`} />)}</div>
    <p className="mt-2 text-[0.8125rem] text-muted">{t(`Step ${step} of ${STEPS}`)}</p>
  </div>;
}
