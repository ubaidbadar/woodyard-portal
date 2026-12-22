import { Link } from 'react-router';
import { ArrowDownToLine, ArrowLeftRight, HandCoins, Receipt, Scale, Truck, Upload, UserRound, type LucideIcon } from 'lucide-react';
import type { Permission } from '../../data/model';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import { useLanguage } from '../../i18n/language';
import Modal from '../../ui/modal';
import { useWorkspace } from './workspace';

const entries: { to: string; label: string; hint: string; icon: LucideIcon; needs: Permission }[] = [
  { to: '/stock-in', label: 'Stock in', hint: 'Sawdust bought and brought to warehouse', icon: ArrowDownToLine, needs: 'AddStockIn' },
  { to: '/send-truck', label: 'Send truck', hint: 'Sell to factory or brick kiln', icon: Truck, needs: 'SendTrucks' },
  { to: '/payment?in=1', label: 'Money in', hint: 'Payment taken from a buyer', icon: Upload, needs: 'AddMoney' },
  { to: '/payment', label: 'Money out / advance', hint: 'Advance or payment to anyone', icon: HandCoins, needs: 'AddMoney' },
  { to: '/wages', label: 'Pay wages', hint: 'Labourers who are still owed', icon: UserRound, needs: 'AddMoney' },
  { to: '/expense', label: 'Expense', hint: 'Rent, diesel, bags, tea, repair', icon: Receipt, needs: 'AddExpenses' },
  { to: '/move-stock', label: 'Move stock', hint: 'From one warehouse to another', icon: ArrowLeftRight, needs: 'MoveStock' },
  { to: '/correct-stock', label: 'Stock correction', hint: 'After weighing, waste, drying', icon: Scale, needs: 'MoveStock' },
];

function NewEntryPanel(tools: OverlayProps) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const people = can('EditPeople') ? [['/people/new', 'Add person'], ['/workshops/new', 'Add workshop']] as const : [];
  return <Modal {...tools} title={t('Add new')}>
    <div className="grid gap-2.5 tab:grid-cols-2">
      {entries.filter((entry) => can(entry.needs)).map((entry) => <Link key={entry.to} to={entry.to} onClick={tools.close} className="flex items-center gap-3 rounded-card border border-line p-3 transition-colors hover:border-action hover:bg-tint">
        <span className="icon-tile"><entry.icon aria-hidden="true" /></span>
        <span className="min-w-0"><span className="block font-bold text-ink">{t(entry.label)}</span><span className="sub">{t(entry.hint)}</span></span>
      </Link>)}
      {people.map(([to, label]) => <Link key={to} to={to} onClick={tools.close} className="btn btn-outline">{t(label)}</Link>)}
    </div>
  </Modal>;
}
const NewEntry = withOverlay(NewEntryPanel) as (props: { component: OverlayTrigger }) => React.ReactNode;
export default NewEntry;
