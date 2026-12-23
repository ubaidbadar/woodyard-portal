import { Mail, Phone } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { SegmentedControl } from '../../ui';
import { TextField } from '../shared/basics';

export type LoginBy = 'phone' | 'email';

interface LoginFieldProps {
  by: LoginBy;
  onBy: (by: LoginBy) => void;
  value: string;
  onText: (text: string) => void;
  error?: string;
  label: string;
  autoComplete?: string;
}

/** Phone | Email, and the box for the chosen one. Same for logging in and for a new account. */
export default function LoginField({ by, onBy, value, onText, error, label, autoComplete = 'username' }: LoginFieldProps) {
  const { t } = useLanguage();
  return <>
    <SegmentedControl aria-label={label} options={[['phone', t('Phone')], ['email', t('Email')]]} value={by} onChange={(next) => { onBy(next); onText(''); }} />
    {by === 'phone' ? <TextField key="phone" label={t('Phone number')} icon={Phone} type="tel" inputMode="tel" dir="ltr" autoComplete={autoComplete} placeholder="0300 1234567" value={value} onText={onText} error={error} />
      : <TextField key="email" label={t('Email')} icon={Mail} type="email" dir="ltr" autoComplete={autoComplete} placeholder="name@gmail.com" value={value} onText={onText} error={error} />}
  </>;
}
