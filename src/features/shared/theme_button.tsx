import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { toggleTheme } from './theme';

/** Dark or light with one tap. It shows where the tap leads: a moon on a light page, a sun on a dark one. */
export default function ThemeButton() {
  const { t } = useLanguage();
  return <button type="button" className="btn btn-icon border border-border bg-surface text-ink hover:border-action hover:bg-tint" aria-label={t('Dark or light')} title={t('Dark or light')} onClick={toggleTheme}>
    <Moon aria-hidden="true" className="in-data-[theme=dark]:hidden" />
    <Sun aria-hidden="true" className="not-in-data-[theme=dark]:hidden" />
  </button>;
}
