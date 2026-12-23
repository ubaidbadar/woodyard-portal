import { setLanguage, useLanguage } from '../../i18n/language';

/** English | اردو. The whole page turns right to left for Urdu. */
export default function LanguageTabs() {
  const { urdu } = useLanguage();
  const tab = 'min-h-11 cursor-pointer rounded-pill px-3.5 text-[0.8125rem] font-bold text-body transition-colors aria-pressed:bg-action aria-pressed:text-on-accent';
  return <div role="group" aria-label="Language" className="inline-flex shrink-0 rounded-pill border border-border gap-1 bg-surface p-px">
    <button type="button" className={tab} aria-pressed={!urdu} onClick={() => void setLanguage(false)}>English</button>
    <button type="button" className={tab} aria-pressed={urdu} onClick={() => void setLanguage(true)} lang="ur">اردو</button>
  </div>;
}
