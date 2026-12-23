import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query as fireQuery } from 'firebase/firestore';
import { ArrowDownToLine, Share2, Users } from 'lucide-react';
import { db } from '../../config/firestore';
import { munn, plural, rs, rsMinus, shiftDay, today } from '../../data/format';
import { rateLabel, type LedgerLine } from '../../data/model';
import { stockPrint } from '../../data/print';
import { toEntry, toLedger } from '../../data/read';
import { rangeTitle, stockReport, stockReportText, type StockReport as Report } from '../../data/reports';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal } from '../../ui';
import { DateField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Line, Metric, Panel, QueryState } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { PrintButton, Ticks, WhatsAppText } from '../shared/share_parts';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';

type Days = 'Today' | 'Yesterday' | 'Range';

/** Who collected how much from which workshop, what it charged, and the advance it has left. */
export default function StockReport() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { byId, people, base, can } = workspace;
  const [days, setDays] = useState<Days>('Today');
  const [dates, setDates] = useState({ from: today(), to: today() });
  const [only, setOnly] = useState<string[]>([]);
  const day = days === 'Yesterday' ? shiftDay(today(), -1) : today();
  const [from, to] = days !== 'Range' ? [day, day] : dates.from <= dates.to ? [dates.from, dates.to] : [dates.to, dates.from];
  const entries = useRecords('entries', toEntry, { where: [['day', '>=', from], ['day', '<=', to]] });
  const ids = [...new Set((entries.data ?? []).flatMap((e) => e.pickups.map((p) => p.workshopId)))].sort().join();
  const [ledgers, setLedgers] = useState<Map<string, LedgerLine[]>>(new Map());
  useEffect(() => {
    if (!ids) return;
    let active = true;
    void Promise.all(ids.split(',').map(async (id) => {
      const person = byId.get(id);
      const found = await getDocs(fireQuery(collection(db, `${base}/workshops/${id}/lines`), orderBy('createdAt', 'desc'), limit(300)));
      return [id, person ? toLedger(person, found.docs.map((d) => ({ ...d.data(), id: d.id }))) : []] as const;
    })).then((all) => { if (active) setLedgers(new Map(all)); }).catch(() => { /* The report still shows, without the advance left. */ });
    return () => { active = false; };
  }, [ids, base, byId]);
  const r = stockReport(from, to, entries.data ?? [], byId, ledgers, only);
  const labourers = people.filter((p) => p.type === 'Labourer');

  return <Page title={t('Stock report')} subtitle={rangeTitle(from, to)} back="/reports" actions={<Modal title={t('Share report')} component={({ open }) => <button className="btn btn-outline btn-icon shrink-0" aria-label={t('Share report')} title={t('Share report')} onClick={open}><Share2 aria-hidden="true" /></button>}><Share report={r} /></Modal>}>
    <div className="flex flex-wrap items-end gap-3">
      <Chips label={t('Period')} options={[['Today', t('Today')], ['Yesterday', t('Yesterday')], ['Range', t('Pick dates')]] as const} value={days} onChange={setDays} />
      <PickPeople several title={t('Choose labourers')} people={labourers} chosen={only} onChange={setOnly} detail={(p) => rateLabel(p) || p.city} component={({ open }) => <button className="chip" onClick={open}><Users aria-hidden="true" />{only.length ? `${only.length} ${t(plural(only.length, 'labourer'))}` : t('All labourers')}</button>} />
      {only.length > 0 && <button className="btn btn-text text-accent" onClick={() => setOnly([])}>{t('Clear')}</button>}
    </div>
    {days === 'Range' && <div className="grid max-w-md grid-cols-2 gap-3"><DateField label={t('From')} value={dates.from} onText={(d) => d && setDates({ ...dates, from: d })} /><DateField label={t('To')} value={dates.to} onText={(d) => d && setDates({ ...dates, to: d })} /></div>}
    <QueryState query={entries} shape="cards">{() => <>
      <div className="grid grid-cols-2 gap-3"><Metric label={t('Collected')} value={`${munn(r.kg)} ${t('munn')}`} tone="good" note={`${r.workshops.length} ${t(plural(r.workshops.length, 'workshop'))}`} /><Metric label={t('Workshops charged')} value={moneyFor(workspace, 'SeeMoneyTotals', r.bill)} note={t('for this stock')} /></div>
      {r.workshops.length === 0 ? <Panel><Empty icon={ArrowDownToLine} title={t('No stock collected')} text={t('Nothing was collected in this period.')} /></Panel> : <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">{r.workshops.map((w) => <Panel key={w.id}>
          <div className="space-y-3">
            <div className="flex items-center gap-3"><Face name={w.name} photo={byId.get(w.id)?.photo} /><p className="min-w-0 flex-1 font-bold text-ink">{w.name}</p><p className="text-end"><span className="amount block text-lg text-accent">{munn(w.kg)} {t('munn')}</span><span className="amount text-sm font-semibold">{moneyFor(workspace, 'SeeMoneyTotals', w.bill)}</span></p></div>
            {can('SeeRates') && <Line label={t('Rate charged')} value={`${rs(w.rate)} / ${t('munn')}`} />}
            {can('SeeAdvance') && w.advanceLeftAfter !== null && <Line label={t('Advance left after')} value={rsMinus(w.advanceLeftAfter)} tone={w.advanceLeftAfter < 0 ? 'bad' : 'good'} />}
            <p className="flex flex-wrap gap-1.5">{w.collectors.map((c) => <span key={c.id} className="rounded-pill bg-canvas px-3 py-1 text-[0.8125rem] font-semibold">{t(c.name)} <span className="amount">{munn(c.kg)}</span></span>)}</p>
          </div>
        </Panel>)}</div>
        <Panel title={t('By labourer')}>{r.labourers.map((l) => <div key={l.id} className="row"><Face name={l.name} photo={byId.get(l.id)?.photo} /><span className="flex-1 font-bold text-ink">{t(l.name)}</span><span className="amount text-accent">{munn(l.kg)} {t('munn')}</span></div>)}</Panel>
      </div>}
    </>}</QueryState>
  </Page>;
}

function Share({ report }: { report: Report }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const mayMoney = can('SeeRates') && can('SeeMoneyTotals');
  const mayAdvance = can('SeeAdvance');
  const [as, setAs] = useState<'text' | 'pdf'>('text');
  const [o, setO] = useState({ money: mayMoney, advance: mayAdvance, who: true });
  const ticks = [
    ...(mayMoney ? [{ key: 'money', label: 'Money charged and rate', hint: 'What each workshop charged, and Rs per munn', on: o.money }] : []),
    ...(mayAdvance ? [{ key: 'advance', label: 'Advance left with each workshop', hint: 'After the last stock in of the period', on: o.advance }] : []),
    { key: 'who', label: 'Who collected from which workshop', hint: 'Each labourer next to the workshop', on: o.who },
  ];
  return <div className="space-y-5">
    {can('Export') && <Chips label={t('Share report')} options={[['text', t('WhatsApp text')], ['pdf', t('PDF')]] as const} value={as} onChange={setAs} />}
    <Ticks always={['Munn collected']} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof typeof o] })} />
    {as === 'text' ? <WhatsAppText text={stockReportText(report, o)} /> : <PrintButton start="Phone page" fileName={`Stock-report-${report.from}`} build={(words) => stockPrint(report, o, words)} />}
  </div>;
}
