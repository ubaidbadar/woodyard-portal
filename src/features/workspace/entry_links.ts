import { ArrowDownToLine, ArrowLeftRight, Banknote, HandCoins, Plus, ReceiptText, Scale, Tag, Truck, Users, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';
import { useWorkspace } from './workspace';

interface EntryLink { to: string; label: string; icon: LucideIcon; needs: Permission; /** On Home, where there is less room. */ short?: string }
/** Every page that adds something. */
export const entryLinks: readonly EntryLink[] = [
  { to: '/stock-in', label: 'Stock in', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', icon: Truck, needs: 'SendTrucks' },
  { to: '/money-in', label: 'Money in', short: 'Payment', icon: Banknote, needs: 'AddMoney' },
  { to: '/money-out', label: 'Money out / advance', icon: HandCoins, needs: 'AddMoney' },
  { to: '/wages', label: 'Pay wages', icon: Users, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', icon: ReceiptText, needs: 'AddExpenses' },
  { to: '/sell-stock', label: 'Sell stock', icon: Tag, needs: 'SendTrucks' },
  { to: '/move-stock', label: 'Move stock', short: 'Move', icon: ArrowLeftRight, needs: 'MoveStock' },
  { to: '/correct-stock', label: 'Stock correction', icon: Scale, needs: 'MoveStock' },
  { to: '/people/new', label: 'Add a person', icon: Plus, needs: 'EditPeople' },
];

/** Those this person may use now: moving needs a second warehouse. */
export function useEntryLinks() {
  const { can, everyWarehouse } = useWorkspace();
  return entryLinks.filter((link) => can(link.needs) && (link.to !== '/move-stock' || everyWarehouse.length > 1));
}
