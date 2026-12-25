import { setLanguage, useLanguage } from '../../i18n/language';
import { SegmentedControl } from '../../ui';

/** English | اردو. The whole page turns right to left for Urdu; the switch keeps its order, so its pill can slide. */
export default function LanguageTabs() {
  const { urdu } = useLanguage();
  return <div dir="ltr" className="shrink-0">
    <SegmentedControl tone="inset" small aria-label="Language" value={urdu ? 'ur' : 'en'} onChange={(next) => void setLanguage(next === 'ur')}
      options={[['en', 'English'], ['ur', <span key="ur" lang="ur">اردو</span>]]} />
  </div>;
}
