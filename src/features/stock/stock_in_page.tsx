import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ArrowDownToLine, FileText, Pencil, Share2 } from 'lucide-react';
import { dayMonth, munn, plural, rs } from '../../data/format';
import { cashPaid, isDirect, onAccount, pickupBill, sourceName, sum, type Entry, type Pickup } from '../../data/model';
import { toEntry } from '../../data/read';
import { mayChange } from '../../data/postings';
import { stockInPrint } from '../../data/print';
import { stockCost, type StockInShare } from '../../data/stock_cost';
import { entryShares } from '../../data/truck_money';
import { peopleIn } from '../../data/words';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import ShareEntry from '../records/share_entry';
import Page from '../shared/page';
import { EndFigure, Empty, Face, Line, Notice, Panel, QueryState, RowText } from '../shared/parts';
import Photo from '../shared/photo';
import { PrintButton, Ticks } from '../shared/share_parts';
import { HIDDEN, moneyFor, useWorkspace } from '../workspace/workspace';
import IconButton from '../shared/icon_button';
import StockShares from './stock_shares';

/** One stock in, with all of it: who it was collected from, the labourers, everything paid for it, and the photos. */
export default function StockInPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { base, can } = useWorkspace();
  const query = useDocument(`${base}/entries/${id}`, toEntry);
  const entry = query.data;
  const cancelled = entry?.status === 'Cancelled';
  // It went straight on a truck, which shows all of it.
  if (entry?.refId && !cancelled) return <Navigate to={`/trucks/${entry.refId}`} replace />;
  const page = (cancel?: () => void) => <Page title={t('Stock in')} back="/stock-ins" actions={entry && !cancelled && <>
    {mayChange(entry) && can('AddStockIn') && can('EditOld') && <IconButton icon={Pencil} to={`/stock-ins/${entry.id}/edit`} label={t('Edit stock in')} />}
    {can('Export') && <ShareStock entry={entry} />}
  </>} menu={[cancel && { label: t('Cancel this entry'), icon: FileText, danger: true, onClick: cancel }]}>
    {cancelled && <Notice tone="bad" title={t('This entry was cancelled.')}>{t('Stock and balances went back as before.')}</Notice>}
    <QueryState query={query} shape="details">{(found) => found ? <Detail entry={found} /> : <Empty icon={ArrowDownToLine} title={t('Nothing found')} />}</QueryState>
  </Page>;
  return entry && !cancelled && can('EditOld') ? <CancelEntry entry={entry} component={({ open }) => page(open)} /> : page();
}

function Detail({ entry: e }: { entry: Entry }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { byId, everyWarehouse, base, can } = workspace;
  const cost = stockCost(e);
  const total = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const count = (n: number, word: string) => `${n} ${t(plural(n, word))}`;
  return <>
    <section className="banner">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm"><bdi>{everyWarehouse.find((w) => w.id === e.warehouseId)?.name}</bdi></p>
        <span className="amount rounded-pill bg-on-accent/20 px-3 py-1.5 text-[0.8125rem]">{dayMonth(e.day)}</span>
      </div>
      <p className="amount text-start text-3xl font-extrabold tracking-tight">{munn(cost.kg)} <span className="text-base">{t('munn')}</span></p>
      <p className="mt-0.5 text-sm">{t('Total cost')} <b className="amount">{total(cost.total)}</b>{can('SeeMoneyTotals') && <> · <span className="amount">{rs(cost.perMunn)}</span> {t('per munn')}</>}</p>
    </section>

    <h2 className="section"><span>{t('Collected from')}</span><span className="sub">{count(e.pickups.length, 'pick-up')}</span></h2>
    <Panel className="py-1.5!">{e.pickups.map((p, i) => <From key={i} pickup={p} />)}</Panel>

    {e.labourerIds.length > 0 && <>
      <h2 className="section"><span>{t('Labourers')}</span><span className="sub">{t('Weight is shared equally')}</span></h2>
      <Panel className="py-1.5!">{e.labourerIds.map((id) => <Link key={id} to={`/people/${id}`} className="row">
        <Face name={byId.get(id)?.name ?? '?'} photo={byId.get(id)?.photo} type="Labourer" />
        <RowText title={byId.get(id)?.name ?? t('Labourer')} detail={`${munn(cost.kgEach)} ${t('munn')}`} />
        <span className="amount text-sm text-ink">{!can('SeeAdvance') ? HIDDEN : e.wages[id] ? rs(e.wages[id]) : t('No wage')}</span>
      </Link>)}</Panel>
    </>}

    <h2 className="section">{t('What it cost')}</h2>
    <Panel className="space-y-2.5">
      <Line label={t('Sawdust')} value={total(cost.sawdust)} />
      {cost.wages > 0 && <Line label={t('Wages')} value={total(cost.wages)} />}
      {e.costs.map((c, i) => <Line key={i} label={t(c.label)} value={total(c.amount)} />)}
      <div className="border-t border-line pt-2.5"><Line strong label={t('Total cost')} value={total(cost.total)} /></div>
    </Panel>
    {can('SeeRates') && can('SeeProfit') && <StockShares shares={entryShares(e)} card="bg-surface shadow-card" />}

    {e.note && <Panel title={t('Note')}><p className="text-sm">{e.note}</p></Panel>}
    {e.photos.length > 0 && <Panel title={t('Slip photos')}><div className="grid grid-cols-4 gap-2">{e.photos.map((id) => <Photo key={id} base={base} id={id} alt={t('Slip photos')} className="aspect-square w-full rounded-control" />)}</div></Panel>}
    {e.status !== 'Cancelled' && <div className="flex justify-end px-2 text-sm"><ShareEntry entry={e} /></div>}
  </>;
}

/** The whole stock in as a PDF, and what to leave out of it. */
function ShareStock({ entry: e }: { entry: Entry }) {
  const { t } = useLanguage();
  const { can, byId, everyWarehouse } = useWorkspace();
  const mayRates = can('SeeRates') && can('SeeMoneyTotals');
  const mayWages = can('SeeAdvance');
  const [o, setO] = useState<StockInShare>({ rates: mayRates, labourers: mayWages, expenses: mayRates });
  const ticks = [
    ...(mayRates ? [{ key: 'rates', label: 'Rates and bills', hint: 'What each workshop charged', on: o.rates }] : []),
    ...(mayWages ? [{ key: 'labourers', label: 'Labourers and wages', hint: "Each one's munn and wage", on: o.labourers }] : []),
    ...(mayRates ? [{ key: 'expenses', label: 'Other expenses', hint: 'Rickshaw, loading, food', on: o.expenses }] : []),
  ];
  const label = t('Share stock in');
  const place = everyWarehouse.find((w) => w.id === e.warehouseId);
  return <Modal title={label} component={({ open }) => <IconButton icon={Share2} label={label} onClick={open} />}>
    <div className="space-y-5">
      <Ticks always={['Munn collected']} ticks={ticks} onToggle={(key) => setO({ ...o, [key]: !o[key as keyof StockInShare] })} />
      {ticks.length === 3 && !ticks.every((tick) => tick.on) && <p className="text-sm text-muted">{t('The total cost shows only when everything is ticked.')}</p>}
      <PrintButton send start="Phone page" fileName={`Stock-in-${e.day}`} build={(words) => stockInPrint(e, place?.name || place?.city || '', peopleIn(byId, words !== null), o, words)} />
    </div>
  </Modal>;
}

/** What one workshop or seller gave, at what rate, and how it was paid. */
function From({ pickup: p }: { pickup: Pickup }) {
  const { t } = useLanguage();
  const { byId, can } = useWorkspace();
  const seller = byId.get(p.workshopId);
  const name = t(sourceName(p, byId));
  const rates = can('SeeRates');
  const cash = sum([p], cashPaid);
  const how = cash === 0 ? t(isDirect(p) ? 'Pay later' : 'On account') : onAccount(p) === 0 ? t('Paid in cash') : `${t('Paid in cash')} ${rs(cash)}`;
  const inside = <><Face name={name} photo={seller?.photo} type={seller?.type ?? 'Workshop'} />
    <RowText title={name} detail={<bdi>{munn(p.kg)} {t('munn')}{rates && ` × ${rs(p.rate)}`}{p.partnerId && can('SeeProfit') && ` · ${p.partnerShare}% ${t('with')} ${byId.get(p.partnerId)?.name ?? t('Partner')}`}</bdi>} />
    <EndFigure value={rates ? rs(pickupBill(p)) : HIDDEN} note={rates && how} /></>;
  return seller ? <Link to={`/${seller.type === 'Workshop' ? 'workshops' : 'people'}/${seller.id}`} className="row">{inside}</Link> : <div className="row">{inside}</div>;
}
