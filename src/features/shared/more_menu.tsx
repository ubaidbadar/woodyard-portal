import { Ellipsis } from 'lucide-react';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu, type DropdownMenuItem } from '../../ui';

/** The three dots and their drop-down menu, the same on a phone, a tablet and a desktop. */
export default function MoreMenu({ items }: { items: DropdownMenuItem[] }) {
  const { t } = useLanguage();
  return <DropdownMenu items={items} trigger={<button type="button" className="btn btn-icon head-icon" aria-label={t('More')} aria-haspopup="menu"><Ellipsis aria-hidden="true" /></button>} />;
}
