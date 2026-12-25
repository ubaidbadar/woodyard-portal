import { Mail, Phone } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl } from '../../ui';
import { PhoneField, TextField } from '../shared/basics';

export type LoginBy = 'phone' | 'email';

interface LoginFieldProps {
  by: LoginBy;
  onBy: (by: LoginBy) => void;
  value: string;
  onText: (text: string) => void;
  error?: string;
  label: string;
}

/** Phone | Email, and the box for the chosen one. */
export default function LoginField({ by, onBy, value, onText, error, label }: LoginFieldProps) {
  const { t } = useLanguage();
  return <>
    <SegmentedControl aria-label={label} options={[['phone', t('Phone')], ['email', t('Email')]]} value={by} onChange={(next) => { onBy(next); onText(''); }} />
    {by === 'phone' ? <PhoneField key="phone" label={t('Phone number')} icon={Phone} inputMode="tel" autoComplete="username" value={value} onText={onText} error={error} />
      : <TextField key="email" label={t('Email')} icon={Mail} type="email" dir="ltr" autoComplete="username" placeholder="name@gmail.com" value={value} onText={onText} error={error} />}
  </>;
}
