import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, FileText, Share2 } from 'lucide-react';
import { dayMonth, dayTitle, isDay, rs, rsMinus, shiftDay, today } from '../../data/format';
import { sum, type PayMethod } from '../../data/model';
import { toEntry } from '../../data/read';
import { dayBookText } from '../../data/reports';
import { ID } from '../../hooks/useCollection';
import { useLanguage } from '../../i18n/language';
import { Chips, Input, Modal } from '../../ui';
import Page from '../shared/page';
import { Empty, Metric, Panel, QueryState } from '../shared/parts';
import { Ticks, WhatsAppText } from '../shared/share_parts';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { EntryTable } from './entry_parts';

const methods: PayMethod[] = ['Cash', 'Bank', 'JazzCash'];

export default function DayBook() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const { business, can } = useWorkspace();
  const asked = params.get('day') ?? '';
  const day = isDay(asked) && asked <= today() ? asked : today();
  const go = (to: string) => setParams(to === today() ? {} : { day: to }, { replace: true });
  const [method, setMethod] = useState<PayMethod | 'All'>('All');
  const [withMoney, setWithMoney] = useState(false);
  const query = useRecords('entries', toEntry, { where: [['day', '==', day]] });
  const days = useRecords('days', (d) => { const x = d as { id: string; moneyIn?: number; moneyOut?: number }; return { id: x.id, in: x.moneyIn ?? 0, out: x.moneyOut ?? 0 }; }, { where: [[ID, '>=', day]] });
  const money = can('SeeMoneyTotals');
  // Closing = cash now, minus what came in and went out on the days after this one.
  const that = days.data?.find((d) => d.id === day) ?? { in: 0, out: 0 };
  const closing = business.cash - sum((days.data ?? []).filter((d) => d.id > day), (d) => d.in - d.out);
  const all = [...(query.data ?? [])].sort((a, b) => minutes(a.time) - minutes(b.time));
  const shown = method === 'All' ? all : all.filter((e) => e.method === method || e.detail.toLowerCase().includes(method.toLowerCase()));
  const tomorrow = shiftDay(day, 1);

  return <Page title={t('Day book')} subtitle={dayTitle(day)} actions={<Modal title={t('Share day book')} component={({ open }) => <button className="btn btn-outline btn-icon shrink-0" aria-label={t('Share day book')} title={t('Share day book')} onClick={open}><Share2 aria-hidden="true" /></button>}>
    <div className="space-y-5">
      <Ticks always={['Stock']} ticks={money ? [{ key: 'money', label: 'Money', hint: 'Amount paid or received on each entry', on: withMoney }] : []} onToggle={() => setWithMoney(!withMoney)} />
      <WhatsAppText text={dayBookText(day, all, withMoney && money)} />
    </div>
  </Modal>}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 max-tab:w-full">
        <button className="chip" aria-label={t('Previous day')} onClick={() => go(shiftDay(day, -1))}><ChevronLeft aria-hidden="true" className="flip" /><span className="max-tab:hidden">{dayMonth(shiftDay(day, -1))}</span></button>
        <Input type="date" aria-label={t('Date')} className="h-12 rounded-pill font-bold" max={today()} value={day} onChange={(event) => event.target.value && go(event.target.value)} />
        <button className="chip" aria-label={t('Next day')} disabled={day >= today()} onClick={() => go(tomorrow)}><span className="max-tab:hidden">{dayMonth(tomorrow)}</span><ChevronRight aria-hidden="true" className="flip" /></button>
      </div>
      <Chips label={t('Paid by')} options={[['All', t('All')] as const, ...methods.map((m) => [m, t(m)] as const)]} value={method} onChange={setMethod} />
    </div>
    {money && <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
      <Metric label={t('Opening cash')} value={rsMinus(closing - that.in + that.out)} />
      <Metric label={t('Money in')} value={rs(that.in)} tone="good" />
      <Metric label={t('Money out')} value={rs(that.out)} tone="bad" />
      <Metric label={t('Closing cash')} value={rsMinus(closing)} />
    </div>}
    <Panel><QueryState query={query}>{() => shown.length ? <EntryTable entries={shown} full /> : <Empty icon={FileText} title={t('No entries')} text={t('Nothing was added on this day.')} />}</QueryState></Panel>
  </Page>;
}

/** "4:05 PM" as minutes of the day, to sort by. */
function minutes(time: string) {
  const [, hour = '0', minute = '0', half] = /(\d+):(\d+)\s*([AP]M)?/i.exec(time) ?? [];
  return (Number(hour) % 12 + (half?.toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(minute);
}
