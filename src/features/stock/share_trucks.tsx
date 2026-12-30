import { useState } from 'react';
import type { Days } from '../../data/days';
import { since, truckListPrint } from '../../data/list_papers';
import type { Truck } from '../../data/model';
import { peopleIn } from '../../data/words';
import { PrintButton, Ticks } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

/**
 * The `list` that the Trucks page shows, of these `days`, each with all of it; `paid` is how much of each is received and `only` the filter
 * that is on. Cost and profit are not in it until they are ticked, as it may go to a buyer.
 */
export default function ShareTruckList({ list, days, paid, only }: { list: Truck[]; days: Days; paid: Map<string, number>; only: string }) {
  const { can, byId } = useWorkspace();
  const mayBills = can('SeeRates');
  const mayProfit = mayBills && can('SeeProfit');
  const [o, setO] = useState({ from: true, bills: mayBills, profit: false });
  const ticks = [
    { key: 'from', label: 'Collected from', hint: 'Each workshop and my stock', on: o.from },
    ...(mayBills ? [{ key: 'bills', label: 'Bills and payments', hint: 'Rate, received, left to take', on: o.bills }] : []),
    ...(mayProfit ? [{ key: 'profit', label: 'Cost and profit', hint: 'Only for you', on: o.profit }] : []),
  ];
  const { from, to } = since(days, list.map((x) => x.day));
  return <div className="space-y-5">
    <Ticks always={['Dates, buyers and munn']} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof typeof o] })} />
    <PrintButton as="PDF" fileName={`Trucks-${from}-to-${to}`}
      build={(words) => truckListPrint(days, list, paid, peopleIn(byId, words !== null), { ...o, payments: o.bills && can('SeeBuyerBalances') }, only, words)} />
  </div>;
}
