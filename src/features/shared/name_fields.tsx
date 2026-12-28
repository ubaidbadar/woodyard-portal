import type { ReactNode } from 'react';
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
  /** Beside each other, on a form with little to say about it. */
  inRow?: boolean;
  /** At the end of the first box, such as the phone's contacts. */
  trailing?: ReactNode;
}

/** A name in English, in Urdu or in both. The box of the chosen language comes first. */
export default function NameFields({ label, value, onChange, error, autoFocus, onLeave, trailing, inRow = false }: NameFieldsProps) {
  const { t, urdu } = useLanguage();
  const box = (language: keyof Names, first: boolean) => <TextField key={language} label={t(`${label} (${language === 'en' ? 'English' : 'Urdu'})`)}
    dir={language === 'ur' ? 'rtl' : undefined} lang={language} autoComplete="off" value={value[language]} onText={(text) => onChange({ ...value, [language]: text })}
    onBlur={onLeave} rightElement={first && trailing} error={first ? error : undefined} autoFocus={autoFocus && first} required={first} />;
  const boxes = <div className={`grid items-start ${inRow ? 'grid-cols-2 gap-2.5' : 'gap-3.5'}`}>{(urdu ? ['ur', 'en'] as const : ['en', 'ur'] as const).map((language, i) => box(language, i === 0))}</div>;
  if (inRow) return boxes;
  return <div className="space-y-1.5">
    {boxes}
    <p className="text-note text-muted">{t('One name is enough.')}</p>
  </div>;
}
