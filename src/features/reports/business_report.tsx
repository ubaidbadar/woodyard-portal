import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../config/firestore';
import { isDay, safeFileName, today } from '../../data/format';
import { sum } from '../../data/model';
import { businessPrint } from '../../data/print';
import { toEntry } from '../../data/read';
import { periodRange, rangeTitle, type Period } from '../../data/reports';
import { entryIn, peopleIn, warehouseIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { Group } from '../shared/fields';
import PrintPage from '../shared/print_page';
import { monthStart, PeriodPicker, Ticks } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

/** Money in and out, stock bought and sold, and every entry of the chosen days, on paper or as a PDF. */
export default function BusinessReport() {
  const { t } = useLanguage();
  const { warehouses, everyWarehouse, byId, business, base, can } = useWorkspace();
  const [params] = useSearchParams();
  const asked = [params.get('from') ?? '', params.get('to') ?? ''];
  const [range, setRange] = useState<{ period: Period; from: string; to: string }>(asked.every(isDay) ? { period: 'Pick dates', from: asked[0]!, to: asked[1]! } : { period: 'This month', from: monthStart(), to: today() });
  const [ids, setIds] = useState<string[]>([]);
  const [money, setMoney] = useState(true);
  const mayMoney = can('SeeMoneyTotals');
  const [from, to] = periodRange(range.period, today(), range.from, range.to) ?? [range.from, range.to];
  return <PrintPage title={t('Business report')} subtitle={rangeTitle(from, to)} back="/reports" fileName={`${safeFileName(business.name)}-${from}-to-${to}`} build={async (words) => {
        const found = await getDocs(query(collection(db, `${base}/entries`), where('day', '>=', from), where('day', '<=', to)));
        // Stock now is only true today, so it is left out of older reports.
        const stockNow = to === today() ? sum(warehouses.filter((w) => !ids.length || ids.includes(w.id)), (w) => w.stockKg) : null;
        // The names follow the language of the paper, which can be another one than the page's.
        const urdu = words !== null;
        const names = { people: peopleIn(byId, urdu), warehouses: everyWarehouse.map((w) => warehouseIn(w, urdu)), t: (text: string) => words?.[text] ?? text };
        return businessPrint(from, to, found.docs.map((d) => entryIn(toEntry({ ...d.data(), id: d.id }), names)), warehouses, ids, money && mayMoney, stockNow, words);
      }}>
        <Group label={t('Days')}><PeriodPicker options={['This month', 'Last month', '3 months']} {...range} onChange={(period, a, b) => setRange({ period, from: a, to: b })} /></Group>
        {warehouses.length > 1 && <Group label={t('Warehouses')}><div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={!ids.length} onClick={() => setIds([])}>{t('All')}</button>
          <Chips label={t('Warehouses')} className="contents" options={warehouses.map((w) => [w.id, w.name] as const)} value={ids} onChange={(id) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])} />
        </div></Group>}
        <Ticks always={['Stock bought and sold']} ticks={mayMoney ? [{ key: 'money', label: 'Money in and out', hint: 'Totals and an amount on each entry', on: money }] : []} onToggle={() => setMoney(!money)} />
  </PrintPage>;
}
