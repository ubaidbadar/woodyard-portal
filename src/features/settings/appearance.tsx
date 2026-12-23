import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import LanguageTabs from '../shared/language_tabs';
import { Panel } from '../shared/parts';
import { setTheme, useTheme } from '../shared/theme';
import SettingsFrame from './settings_frame';

export default function Appearance() {
  const { t } = useLanguage();
  const theme = useTheme();
  return <SettingsFrame title={t('Language and look')} subtitle={t('Only for this browser')}><Panel>
    <div className="row flex-wrap"><span className="flex-1 font-semibold text-ink">{t('Language')}</span><LanguageTabs /></div>
    <div className="row flex-wrap"><span className="flex-1 font-semibold text-ink">{t('Dark mode')}</span><Chips label={t('Dark mode')} options={[['Auto', t('Auto')], ['Light', t('Light')], ['Dark', t('Dark')]] as const} value={theme} onChange={setTheme} /></div>
  </Panel></SettingsFrame>;
}
