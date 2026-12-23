import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { ArrowDownToLine, ArrowLeftRight, Banknote, HandCoins, Plus, Receipt, Scale, Truck, Users, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { DropdownMenu } from '../../ui';
import { useWorkspace } from './workspace';

const entries: { to: string; label: string; icon: LucideIcon; needs: Permission }[] = [
  { to: '/stock-in', label: 'Stock in', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', icon: Truck, needs: 'SendTrucks' },
  { to: '/money-in', label: 'Money in', icon: Banknote, needs: 'AddMoney' },
  { to: '/money-out', label: 'Money out / advance', icon: HandCoins, needs: 'AddMoney' },
  { to: '/wages', label: 'Pay wages', icon: Users, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', icon: Receipt, needs: 'AddExpenses' },
  { to: '/move-stock', label: 'Move stock', icon: ArrowLeftRight, needs: 'MoveStock' },
  { to: '/correct-stock', label: 'Stock correction', icon: Scale, needs: 'MoveStock' },
  { to: '/people/new', label: 'Add a person', icon: Plus, needs: 'EditPeople' },
];

/** Everything this person may add, under one button. */
export default function NewEntry({ trigger }: { trigger: ReactNode }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const navigate = useNavigate();
  const items = entries.filter((entry) => can(entry.needs)).map((entry) => ({ label: t(entry.label), icon: entry.icon, onClick: () => void navigate(entry.to) }));
  return items.length > 0 && <DropdownMenu trigger={trigger} items={items} />;
}
