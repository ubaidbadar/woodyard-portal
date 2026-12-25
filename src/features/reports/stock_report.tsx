import { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query as fireQuery } from 'firebase/firestore';
import { Link } from 'react-router';
import { ArrowDownToLine, Share2, Users } from 'lucide-react';
import { db } from '../../config/firestore';
import { usualDays, type Days } from '../../data/days';
import { munn, rs, rsMinus, today } from '../../data/format';
import { isDirect, rateLabel, type LedgerLine } from '../../data/model';
import { stockPrint } from '../../data/print';
import { toLedger } from '../../data/read';
import { sellerCounts, stockReport, type StockReport as Report } from '../../data/reports';
import { peopleIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import { DaysField } from '../shared/days_sheet';
import ChooseBox from '../shared/choose_box';
import Page from '../shared/page';
import { Empty, Face, Line, Metric, Panel, QueryState } from '../shared/parts';
import PickPeople from '../shared/pick_people';
import { PrintButton, Ticks } from '../shared/share_parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';

/** Who collected how much from which workshop, what it charged, and the advance it has left. */
export default function StockReport() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { byId, people, base, can } = workspace;
  const [days, setDays] = useState<Days>(usualDays(today()).Today);
  const { from, to } = days;
  const [only, setOnly] = useState<string[]>([]);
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
  return <Modal title={t('Share report')} component={({ open }) => <Page title={t('Stock report')} subtitle={t('What was collected')} back="/reports" actions={can('Export') && <button type="button" className="btn btn-icon head-icon" aria-label={t('Share report')} title={t('Share report')} onClick={open}><Share2 aria-hidden="true" /></button>}>
    <DaysField label={t('Period')} days={days} onPick={setDays} />
    {labourers.length > 1 && <PickPeople several everyone={t('All labourers')} title={t('Choose labourers')} people={labourers} chosen={only} onChange={setOnly} detail={(p) => rateLabel(p) || p.city} component={({ open: pick }) => <ChooseBox bare label={t('Choose labourers')} icon={Users} text={labourerNames} className="font-semibold" onClick={pick} />} />}
    <QueryState query={entries} shape="cards">{() => <>
      <div className="grid grid-cols-2 gap-3"><Metric label={t('Collected')} value={`${munn(r.kg)} ${t('munn')}`} tone="good" note={`${t('from')} ${sellerCounts(r).map(([n, word]) => `${n} ${t(word)}`).join(' + ')}`} /><Metric label={t(cash ? 'Sawdust bills' : 'Workshops charged')} value={moneyFor(workspace, 'SeeMoneyTotals', r.bill)} note={t('for this stock')} /></div>
      {r.workshops.length === 0 ? <Panel><Empty icon={ArrowDownToLine} title={t('No stock collected')} text={t('Nothing was collected in this period.')} /></Panel> : <div className="grid items-start gap-4 *:min-w-0">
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
  const { can } = useWorkspace();
  const mayMoney = can('SeeRates') && can('SeeMoneyTotals');
  const mayAdvance = can('SeeAdvance');
  const [o, setO] = useState({ money: mayMoney, advance: mayAdvance, who: true });
  const ticks = [
    ...(mayMoney ? [{ key: 'money', label: 'Money charged and rate', hint: 'What each workshop charged, and Rs per munn', on: o.money }] : []),
    ...(mayAdvance ? [{ key: 'advance', label: 'Advance left with each workshop', hint: 'After the last stock in of the period', on: o.advance }] : []),
    { key: 'who', label: 'Who collected from which workshop', hint: 'Each labourer next to the workshop', on: o.who },
  ];
  return <div className="space-y-5">
    <Ticks always={['Munn collected']} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof typeof o] })} />
    <PrintButton start="Phone page" fileName={`Stock-report-${report(false).from}`} build={(words) => stockPrint(report(words !== null), o, words)} />
  </div>;
}
