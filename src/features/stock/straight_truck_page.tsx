import { Link } from 'react-router';
import { Check } from 'lucide-react';
import { rs, rsMinus } from '../../data/format';
import type { Truck } from '../../data/model';
import { truckMoney } from '../../data/truck_money';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Card, toast } from '../../ui';
import { BottomBar } from '../shared/form_layout';
import { Bar, Panel, SaveButton, SaveError } from '../shared/parts';
import usePaidTrucks from '../workspace/usePaidTrucks';
import { HIDDEN, useWorkspace } from '../workspace/workspace';
import SaleLines from './sale_lines';
import StockSides from './stock_sides';
import { TruckPhotos } from './truck_page';
import { ShareLines, SideLines } from './truck_shares';

/** A truck filled at the workshops, or a sale to another business of yours: what the buyer has paid of it, the profit and who gets it, and how that is worked out. */
export default function StraightTruck({ truck, cancelled }: { truck: Truck; cancelled: boolean }) {
  const { t } = useLanguage();
  const { can, repo } = useWorkspace();
  const saving = useSave();
  const { save } = saving;
  const money = truckMoney(truck);
  const buyer = truck.drops[0]?.buyerId;
  const profit = can('SeeProfit') && can('SeeRates');
  return <>
    {!cancelled && <Paid truck={truck} sale={money.sale} />}
    {profit && truck.soldTo && <Card className="space-y-3"><StockSides truck={truck} paid={`${truck.number} ${t('pays')}`} /></Card>}
    {profit && !truck.soldTo && <Card className="space-y-2.5">
      <div><p className="sub">{t(money.whole >= 0 ? 'Profit' : 'Loss')}</p><p className="amount text-start text-2xl font-extrabold text-ink">{rs(money.whole)}</p></div>
      {money.partners && <ShareLines truck={truck} />}
    </Card>}
    {profit && !truck.soldTo && <Panel className="space-y-2.5">{money.partners ? <SideLines truck={truck} /> : <SaleLines truck={truck} />}</Panel>}
    {!truck.soldTo && <TruckPhotos truck={truck} save={save} />}
    <SaveError form={saving} />
    {!cancelled && !truck.paidNow && <BottomBar><div className="flex gap-3">
      {truck.step !== 'Delivered' && <SaveButton form={saving} type="button" className="btn btn-outline min-h-13 flex-1" onClick={() => void save(() => repo.markDelivered(truck.id), () => toast.success(t('Marked delivered')))}><Check aria-hidden="true" />{t('Delivered')}</SaveButton>}
      {buyer && can('AddMoney') && <Link to={`/money-in?person=${buyer}`} className="btn btn-primary min-h-13 flex-1">{t('Take payment')}</Link>}
    </div></BottomBar>}
  </>;
}

/** The buyer's money pays the oldest truck first. */
function Paid({ truck, sale }: { truck: Truck; sale: number }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const paid = usePaidTrucks().data?.paid.get(truck.id);
  const seen = can('SeeBuyerBalances') && can('SeeRates');
  return <Card className="space-y-2">
    <div><p className="sub">{t('Buyer paid')}</p><p className="amount text-start text-2xl font-extrabold text-accent">{!seen ? HIDDEN : paid === undefined ? '…' : rsMinus(paid)}</p></div>
    {seen && <><Bar part={paid !== undefined && sale > 0 ? paid / sale : 0} /><p className="sub">{t('of')} {rs(sale)}</p></>}
  </Card>;
}
