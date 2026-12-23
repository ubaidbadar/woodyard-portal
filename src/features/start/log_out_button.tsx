import { LogOut } from 'lucide-react';
import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';

export default function LogOutButton() {
  const { t } = useLanguage();
  return <button type="button" className="btn btn-outline btn-icon size-11 min-h-0 shrink-0" aria-label={t('Log out')} title={t('Log out')} onClick={() => void logout()}><LogOut aria-hidden="true" className="flip" /></button>;
}
