import { useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { Lock } from 'lucide-react';
import { db } from '../../config/firestore';
import { safeFileName, today } from '../../data/format';
import { sum } from '../../data/model';
import { businessPrint } from '../../data/print';
import { toEntry } from '../../data/read';
import { periodRange, type Period } from '../../data/reports';
import { useLanguage } from '../../i18n/language';
import { Chips } from '../../ui';
import { Group } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Panel } from '../shared/parts';
import { monthStart, PeriodPicker, PrintButton, Ticks } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

/** Money in and out, stock bought and sold, and every entry of the chosen days, on paper or as a PDF. */
export default function BusinessReport() {
  const { t } = useLanguage();
  const { warehouses, business, base, can } = useWorkspace();
  const [range, setRange] = useState<{ period: Period; from: string; to: string }>({ period: 'This month', from: monthStart(), to: today() });
  const [ids, setIds] = useState<string[]>([]);
  const [money, setMoney] = useState(true);
  const mayMoney = can('SeeMoneyTotals');
  const [from, to] = periodRange(range.period, today(), range.from, range.to) ?? [range.from, range.to];
  if (!can('Export')) return <Page title={t('Business report')} back="/reports"><Panel><Empty icon={Lock} title={t('Not available')} text={t('Ask the owner to share this report with you.')} /></Panel></Page>;
  return <Page title={t('Business report')} back="/reports">
    <div className="max-w-2xl"><Panel>
      <PrintButton fileName={`${safeFileName(business.name)}-${from}-to-${to}`} build={async (words) => {
        const found = await getDocs(query(collection(db, `${base}/entries`), where('day', '>=', from), where('day', '<=', to)));
        // Stock now is only true today, so it is left out of older reports.
        const stockNow = to === today() ? sum(warehouses.filter((w) => !ids.length || ids.includes(w.id)), (w) => w.stockKg) : null;
        return businessPrint(from, to, found.docs.map((d) => toEntry({ ...d.data(), id: d.id })), warehouses, ids, money && mayMoney, stockNow, words);
      }}>
        <Group label={t('Days')}><PeriodPicker options={['This month', 'Last month', '3 months']} {...range} onChange={(period, a, b) => setRange({ period, from: a, to: b })} /></Group>
        <Group label={t('Warehouses')}><div className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={!ids.length} onClick={() => setIds([])}>{t('All')}</button>
          <Chips wrap label={t('Warehouses')} options={warehouses.map((w) => [w.id, w.name] as const)} value={ids} onChange={(id) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])} />
        </div></Group>
        <Ticks always={['Stock bought and sold']} ticks={mayMoney ? [{ key: 'money', label: 'Money in and out', hint: 'Totals and an amount on each entry', on: money }] : []} onToggle={() => setMoney(!money)} />
      </PrintButton>
    </Panel></div>
  </Page>;
}
