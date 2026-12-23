import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query as fireQuery } from 'firebase/firestore';
import { Link } from 'react-router';
import { ArrowDownToLine, ChevronDown, Share2, Users } from 'lucide-react';
import { db } from '../../config/firestore';
import { munn, rs, rsMinus, shiftDay, today } from '../../data/format';
import { isDirect, rateLabel, type LedgerLine } from '../../data/model';
import { stockPrint } from '../../data/print';
import { toLedger } from '../../data/read';
import { rangeTitle, sellerCounts, stockReport, stockReportText, type StockReport as Report } from '../../data/reports';
import { peopleIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal } from '../../ui';
import { formInputBaseClasses } from '../../utils/styles';
import { DateField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Face, Line, Metric, Panel, QueryState } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { PrintButton, Ticks, WhatsAppText } from '../shared/share_parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

type Days = 'Today' | 'Yesterday' | 'Day' | 'Range';

/** Who collected how much from which workshop, what it charged, and the advance it has left. */
export default function StockReport() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { byId, people, base, can } = workspace;
  const [days, setDays] = useState<Days>('Today');
  const [dates, setDates] = useState({ from: today(), to: today() });
  const [only, setOnly] = useState<string[]>([]);
  const day = days === 'Yesterday' ? shiftDay(today(), -1) : days === 'Day' ? dates.from : today();
  const [from, to] = days !== 'Range' ? [day, day] : dates.from <= dates.to ? [dates.from, dates.to] : [dates.to, dates.from];
  const entries = useEntries({ where: [['day', '>=', from], ['day', '<=', to]] });
  const ids = [...new Set((entries.data ?? []).flatMap((e) => e.pickups.filter((p) => !isDirect(p)).map((p) => p.workshopId)))].sort().join();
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
  const cash = r.workshops.some((w) => w.direct);
  const labourers = people.filter((p) => p.type === 'Labourer');

  const labourerNames = only.length ? only.map((id) => byId.get(id)?.name).filter(Boolean).join(', ') : `${t('All labourers')} · ${labourers.length}`;
  return <Modal title={t('Share report')} component={({ open }) => <Page title={t('Stock report')} subtitle={t('What was collected')} back="/reports" menu={[{ label: t('Share report'), icon: Share2, onClick: open }]} plain>
    <Chips label={t('Period')} options={[['Today', t('Today')], ['Yesterday', t('Yesterday')], ['Day', t('Pick day')], ['Range', t('Range')]] as const} value={days} onChange={setDays} />
    {days === 'Day' && <div className="max-w-xs"><DateField label={t('Date')} value={dates.from} onText={(d) => d && setDates({ from: d, to: d })} /></div>}
    {days === 'Range' && <div className="grid max-w-md grid-cols-2 gap-3"><DateField label={t('From')} value={dates.from} onText={(d) => d && setDates({ ...dates, from: d })} /><DateField label={t('To')} value={dates.to} onText={(d) => d && setDates({ ...dates, to: d })} /></div>}
    <p className="text-sm text-muted"><bdi>{rangeTitle(from, to)}</bdi></p>
    {labourers.length > 1 && <PickPeople several everyone={t('All labourers')} title={t('Choose labourers')} people={labourers} chosen={only} onChange={setOnly} detail={(p) => rateLabel(p) || p.city} component={({ open: pick }) => <button type="button" className={`${formInputBaseClasses} flex h-12 cursor-pointer items-center gap-2.5 text-start tab:max-w-80`} onClick={pick}><Users aria-hidden="true" className="text-muted" /><span className="min-w-0 flex-1 truncate font-semibold text-ink">{labourerNames}</span><ChevronDown aria-hidden="true" className="text-muted" /></button>} />}
    <QueryState query={entries} shape="cards">{() => <>
      <div className="grid grid-cols-2 gap-3"><Metric label={t('Collected')} value={`${munn(r.kg)} ${t('munn')}`} tone="good" note={`${t('from')} ${sellerCounts(r).map(([n, word]) => `${n} ${t(word)}`).join(' + ')}`} /><Metric label={t(cash ? 'Sawdust bills' : 'Workshops charged')} value={moneyFor(workspace, 'SeeMoneyTotals', r.bill)} note={t('for this stock')} /></div>
      {r.workshops.length === 0 ? <Panel><Empty icon={ArrowDownToLine} title={t('No stock collected')} text={t('Nothing was collected in this period.')} /></Panel> : <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.6fr_1fr]">
        <section className="space-y-2.5"><h2 className="px-0.5 text-[0.9375rem] font-bold text-ink">{t(cash ? 'By seller' : 'By workshop')}</h2>{r.workshops.map((w) => <Panel key={w.id}>
          <div className="space-y-2">
            <div className="flex items-center gap-3"><Face name={w.name} photo={byId.get(w.id)?.photo} />{w.direct ? <span className="min-w-0 flex-1 font-semibold text-ink">{t(w.name)}</span> : <Link to={`/workshops/${w.id}`} className="min-w-0 flex-1 font-semibold text-ink hover:text-accent">{w.name}</Link>}<p className="text-end"><span className="amount good block text-lg">{munn(w.kg)} {t('munn')}</span><span className="amount text-[0.8125rem] font-normal text-muted">{moneyFor(workspace, 'SeeMoneyTotals', w.bill)}</span></p></div>
            {can('SeeRates') && <Line label={t('Rate charged')} value={`${rs(w.rate)} ${t('per munn')}`} />}
            {can('SeeAdvance') && w.advanceLeftAfter !== null && <Line label={t('Advance left after')} value={rsMinus(w.advanceLeftAfter)} tone={w.advanceLeftAfter < 0 ? 'bad' : undefined} />}
            <p className="text-[0.8125rem] text-muted">{t('Collected by')}</p>
            <p className="flex flex-wrap gap-1.5">{w.collectors.map((c) => <span key={c.id} className="rounded-pill bg-canvas px-3 py-1 text-[0.8125rem] font-semibold">{t(c.name)} <span className="amount">{munn(c.kg)}</span></span>)}</p>
          </div>
        </Panel>)}</section>
        <section className="space-y-2.5"><h2 className="px-0.5 text-[0.9375rem] font-bold text-ink">{t('By labourer')}</h2>
          <Panel>{r.labourers.map((l) => <div key={l.id} className="row"><Face name={l.name} photo={byId.get(l.id)?.photo} /><span className="flex-1 font-semibold text-ink">{t(l.name)}</span><span className="amount good">{munn(l.kg)} {t('munn')}</span></div>)}</Panel>
          <button type="button" className="btn btn-primary btn-large" onClick={open}><Share2 aria-hidden="true" />{t('Share report')}</button>
        </section>
      </div>}
    </>}</QueryState>
  </Page>}><Share report={(urdu) => stockReport(from, to, entries.data ?? [], peopleIn(byId, urdu), ledgers, only)} /></Modal>;
}

/** `report` gives it with the names in the language of the paper, which can be another one than the page's. */
function Share({ report }: { report: (urdu: boolean) => Report }) {
  const { t, urdu } = useLanguage();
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
    {can('Export') && <Chips label={t('Send as')} options={[['text', t('WhatsApp text')], ['pdf', t('PDF')]] as const} value={as} onChange={setAs} />}
    <Ticks always={['Munn collected']} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof typeof o] })} />
    {as === 'text' ? <WhatsAppText text={stockReportText(report(urdu), o)} /> : <PrintButton start="Phone page" fileName={`Stock-report-${report(urdu).from}`} build={(words) => stockPrint(report(words !== null), o, words)} />}
  </div>;
}
