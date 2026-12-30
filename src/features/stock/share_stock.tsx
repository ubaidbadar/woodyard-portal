import { useState } from 'react';
import type { Days } from '../../data/days';
import { since, stockListPrint } from '../../data/list_papers';
import type { Entry, Person } from '../../data/model';
import { stockInPrint, type PrintReport, type PrintWords } from '../../data/print';
import type { StockInShare, Whose } from '../../data/stock_cost';
import { peopleIn, warehouseIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { PrintButton, Ticks } from '../shared/share_parts';
import type { SendAs } from '../shared/print_report';
import { useWorkspace } from '../workspace/workspace';

/** The whole stock in as a picture or PDF, and what to leave out of it. */
export default function ShareStockIn({ entry: e }: { entry: Entry }) {
  const { everyWarehouse } = useWorkspace();
  const place = everyWarehouse.find((w) => w.id === e.warehouseId);
  return <ShareStock always="Munn collected" fileName={`Stock-in-${e.day}`} build={(o, people, words) => stockInPrint(e, place?.name || place?.city || '', people, o, words)} />;
}

/** The `list` that the Stock page shows, of these `days`, each with all of it. With a tab open, only the part that is `whose`. */
export function ShareStockList({ list, days, whose }: { list: Entry[]; days: Days; whose: Whose }) {
  const { everyWarehouse, can } = useWorkspace();
  const { from, to } = since(days, list.map((e) => e.day));
  return <ShareStock always="Dates, workshops and munn" as="PDF" fileName={`Stock-${from}-to-${to}`}
    build={(o, people, words) => stockListPrint(days, list, whose, everyWarehouse.map((w) => warehouseIn(w, words !== null)), people, o, can('SeeProfit'), words)} />;
}

/** What to leave out of a paper about stock. What someone may not see is never in it. */
function ShareStock({ always, as, fileName, build }: { always: string; as?: SendAs; fileName: string; build: (o: StockInShare, people: Map<string, Person>, words: PrintWords) => PrintReport }) {
  const { t } = useLanguage();
  const { can, byId } = useWorkspace();
  const mayRates = can('SeeRates') && can('SeeMoneyTotals');
  const mayWages = can('SeeAdvance');
  const [o, setO] = useState<StockInShare>({ rates: mayRates, labourers: mayWages, expenses: mayRates });
  const ticks = [
    ...(mayRates ? [{ key: 'rates', label: 'Rates and bills', hint: 'What each workshop charged', on: o.rates }] : []),
    ...(mayWages ? [{ key: 'labourers', label: 'Labourers and wages', hint: "Each one's munn and wage", on: o.labourers }] : []),
    ...(mayRates ? [{ key: 'expenses', label: 'Other expenses', hint: 'Rickshaw, loading, food', on: o.expenses }] : []),
  ];
  return <div className="space-y-5">
    <Ticks always={[always]} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof StockInShare] })} />
    {ticks.length === 3 && !ticks.every((tick) => tick.on) && <p className="text-sm text-muted">{t('The total cost shows only when everything is ticked.')}</p>}
    <PrintButton as={as} fileName={fileName} build={(words) => build(o, peopleIn(byId, words !== null), words)} />
  </div>;
}
