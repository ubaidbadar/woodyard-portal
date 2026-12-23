import { logout } from '../../auth';
import { useLanguage } from '../../i18n/language';
import { ConfirmModal } from '../../ui';

/** Red words, as in the phone app, and it asks before logging out. */
export default function LogOutButton() {
  const { t } = useLanguage();
  return <ConfirmModal title={t('Log out?')} description={t('You will need to log in again to open your businesses.')} confirmText={t('Log out')} cancelText={t('Cancel')} onConfirm={() => void logout()}
    component={({ open }) => <button type="button" className="btn btn-text bad min-h-11 shrink-0 px-3 hover:text-debit" onClick={open}>{t('Log out')}</button>} />;
}
