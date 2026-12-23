import type { Names } from '../../data/names';
import { useLanguage } from '../../i18n/language';
import { TextField } from './basics';

interface NameFieldsProps {
  /** "Workshop name" or "City name". */
  label: string;
  value: Names;
  onChange: (names: Names) => void;
  error?: string;
  autoFocus?: boolean;
  /** When the cursor leaves a box, such as to fill in the other name of a known city. */
  onLeave?: () => void;
}

/** A name in English, in Urdu or in both. The box of the chosen language comes first. */
export default function NameFields({ label, value, onChange, error, autoFocus, onLeave }: NameFieldsProps) {
  const { t, urdu } = useLanguage();
  const box = (language: keyof Names, first: boolean) => <TextField key={language} label={t(`${label} (${language === 'en' ? 'English' : 'Urdu'})`)}
    dir={language === 'en' ? 'ltr' : 'rtl'} lang={language} autoComplete="off" value={value[language]} onText={(text) => onChange({ ...value, [language]: text })}
    onBlur={onLeave} error={first ? error : undefined} autoFocus={autoFocus && first} />;
  return <div className="space-y-1.5">
    <div className="grid items-start gap-3 tab:grid-cols-2">{(urdu ? ['ur', 'en'] as const : ['en', 'ur'] as const).map((language, i) => box(language, i === 0))}</div>
    <p className="text-[0.8125rem] text-muted">{t('One name is enough.')}</p>
  </div>;
}
