import type { ReactElement } from 'react';
import { useNavigate } from 'react-router';
import { ArrowDownToLine, ArrowLeftRight, Banknote, HandCoins, Plus, ReceiptText, Scale, Tag, Truck, Users, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import ActionMenu from '../shared/action_menu';
import { useOthersOwned, useWorkspace } from './workspace';

const entries: { to: string; label: string; icon: LucideIcon; needs: Permission }[] = [
  { to: '/stock-in', label: 'Stock in', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', icon: Truck, needs: 'SendTrucks' },
  { to: '/money-in', label: 'Money in', icon: Banknote, needs: 'AddMoney' },
  { to: '/money-out', label: 'Money out / advance', icon: HandCoins, needs: 'AddMoney' },
  { to: '/wages', label: 'Pay wages', icon: Users, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', icon: ReceiptText, needs: 'AddExpenses' },
  { to: '/sell-stock', label: 'Sell stock', icon: Tag, needs: 'SendTrucks' },
  { to: '/move-stock', label: 'Move stock', icon: ArrowLeftRight, needs: 'MoveStock' },
  { to: '/correct-stock', label: 'Stock correction', icon: Scale, needs: 'MoveStock' },
  { to: '/people/new', label: 'Add a person', icon: Plus, needs: 'EditPeople' },
];

/** Everything this person may add, under one button. */
export default function NewEntry({ button }: { button: (props: { onClick?: () => void }) => ReactElement }) {
  const { t } = useLanguage();
  const { can, everyWarehouse } = useWorkspace();
  const others = useOthersOwned();
  const navigate = useNavigate();
  const items = entries.filter((entry) => can(entry.needs) && (entry.to !== '/move-stock' || everyWarehouse.length > 1) && (entry.to !== '/sell-stock' || others.length > 0)).map((entry) => ({ label: t(entry.label), icon: entry.icon, onClick: () => void navigate(entry.to) }));
  return items.length > 0 && <ActionMenu title={t('New entry')} items={items} button={button} />;
}
