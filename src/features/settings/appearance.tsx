import { useLanguage } from '../../i18n/language';
import LanguageTabs from '../shared/language_tabs';
import { Panel } from '../shared/parts';
import ThemeRow from '../shared/theme_row';
import SettingsFrame from './settings_frame';

export default function Appearance() {
  const { t } = useLanguage();
  return <SettingsFrame title={t('Language and look')} subtitle={t('Only for this browser')}><Panel>
    <div className="row flex-wrap"><span className="flex-1 font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
    <ThemeRow />
  </Panel></SettingsFrame>;
}
