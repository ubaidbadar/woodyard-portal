import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Truck } from '../../data/model';
import { allBack } from '../../data/truck_money';
import type { Save } from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Modal, toast } from '../../ui';
import { BottomBar } from '../shared/form_layout';
import { SaveButton } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import CompleteOrder from './complete_order';
import FactoryWeight from './factory_weight';
import ReopenOrder from './reopen_order';

/** What comes next for this order: it reaches the factory, the buyer pays, it is completed; and a completed one can be opened again by the owner. */
export default function OrderActions({ truck, paid, form }: { truck: Truck; paid?: number[]; form: Save }) {
  const { t } = useLanguage();
  const { can, me, repo } = useWorkspace();
  const mayEdit = can('SendTrucks') && can('EditOld') && !truck.soldTo;
  const pays = can('AddMoney') && !truck.paidNow && !truck.completed && !allBack(truck);
  const buyers = [...new Set(truck.drops.map((d) => d.buyerId))];
  const step = (label: string, title: string, look: string, panel: (close: () => void) => ReactNode) =>
    <Modal title={t(title)} component={({ open }) => <button type="button" className={`btn ${look} min-h-13 min-w-0 flex-1 px-2!`} onClick={open}>{t(label)}</button>}>{panel}</Modal>;
  const next = truck.completed ? me.role === 'Owner' && step('Reopen order', 'Reopen this order?', 'btn-outline', (close) => <ReopenOrder truck={truck} close={close} />)
    : truck.soldTo || allBack(truck) ? false
      : truck.step !== 'Delivered' ? (mayEdit ? step('Reached factory', 'Reached factory', 'btn-primary', (close) => <FactoryWeight truck={truck} close={close} />)
        // Who may not change a saved truck only says that it arrived.
        : <SaveButton form={form} type="button" className="btn btn-primary min-h-13 min-w-0 flex-1 px-2!" onClick={() => void form.save(() => repo.markDelivered(truck.id), () => toast.success(t('Marked delivered')))}>{t('Mark delivered')}</SaveButton>)
        : mayEdit && pays && can('SeeRates') && paid && step('Complete order', 'Complete order', 'btn-primary', (close) => <CompleteOrder truck={truck} paid={paid} close={close} />);
  if (!pays && !next) return null;
  return <BottomBar><div className="flex gap-3">
    {pays && <Link to={buyers.length === 1 ? `/money-in?person=${buyers[0]}` : '/money-in'} className="btn btn-outline min-h-13 min-w-0 flex-1 px-2!">{t('Take payment')}</Link>}
    {next}
  </div></BottomBar>;
}
