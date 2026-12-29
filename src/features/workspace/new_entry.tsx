import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { useLanguage } from '../../i18n/language';
import ActionMenu from '../shared/action_menu';
import { useEntryLinks } from './entry_links';
import { useOthersOwned } from './workspace';

/** Everything this person may add, under one button. */
export default function NewEntry({ button }: { button: (props: { onClick?: () => void }) => ReactElement }) {
  const { t } = useLanguage();
  const links = useEntryLinks();
  const others = useOthersOwned();
  const navigate = useNavigate();
  const items = links.filter((entry) => entry.to !== '/sell-stock' || others.length > 0).map((entry) => ({ label: t(entry.label), icon: entry.icon, onClick: () => void navigate(entry.to) }));
  return items.length > 0 && <ActionMenu title={t('Add new')} items={items} button={button} />;
}
