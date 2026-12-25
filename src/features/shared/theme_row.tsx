import { Moon } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl } from '../../ui';
import { setTheme, useTheme } from './theme';

/** Dark mode as a line of a list. Auto follows the phone or computer. */
export default function ThemeRow() {
  const { t } = useLanguage();
  return <div className="row min-h-15"><span className="icon-tile tone-plain"><Moon aria-hidden="true" /></span><span className="flex-1 font-semibold wrap-normal text-ink">{t('Dark mode')}</span>
    <SegmentedControl tone="inset" small aria-label={t('Dark mode')} options={[['Auto', t('Auto')], ['Light', t('Light')], ['Dark', t('Dark')]] as const} value={useTheme()} onChange={setTheme} /></div>;
}
