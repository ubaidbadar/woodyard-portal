import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ArrowDownToLine, Pencil, Share2, X } from 'lucide-react';
import { dayMonth, munn, plural, rs } from '../../data/format';
import { cashPaid, isDirect, onAccount, pickupBill, sourceName, sum, type Entry, type Pickup } from '../../data/model';
import { toEntry } from '../../data/read';
import { mayChange } from '../../data/postings';
import { stockCost } from '../../data/stock_cost';
import { entryShares } from '../../data/truck_money';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Modal } from '../../ui';
import CancelEntry from '../records/cancel_entry';
import Page from '../shared/page';
import { EndFigure, Empty, Face, Line, Notice, Panel, QueryState, RowText, Summary } from '../shared/parts';
import Photo from '../shared/photo';
import { HIDDEN, moneyFor, useWorkspace } from '../workspace/workspace';
import ShareStockIn from './share_stock';
import StockShares from './stock_shares';

/** One stock in, with all of it: who it was collected from, the labourers, everything paid for it, and the photos. */
export default function StockInPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { base, can } = useWorkspace();
  const query = useDocument(`${base}/entries/${id}`, toEntry);
  const entry = query.data;
  const cancelled = entry?.status === 'Cancelled';
  // It went straight on a truck, which shows all of it.
  if (entry?.refId && !cancelled) return <Navigate to={`/trucks/${entry.refId}`} replace />;
  const page = (cancel?: () => void, share?: () => void) => <Page title={t('Stock in')} back="/stock-ins" menu={entry && !cancelled ? [
    mayChange(entry) && can('AddStockIn') && can('EditOld') && { label: t('Edit'), icon: Pencil, onClick: () => void navigate(`/stock-ins/${entry.id}/edit`) },
    share && { label: t('Share'), icon: Share2, onClick: share }, cancel && { label: t('Cancel this entry'), icon: X, danger: true, onClick: cancel },
  ] : []}>
    {cancelled && <Notice tone="bad" title={t('This entry was cancelled.')}>{t('Stock and balances went back as before.')}</Notice>}
    <QueryState query={query} shape="stock">{(found) => found ? <Detail entry={found} /> : <Empty icon={ArrowDownToLine} title={t('Nothing found')} />}</QueryState>
  </Page>;
  if (!entry || cancelled) return page();
  const withShare = (cancel?: () => void) => (can('Export') ? <Modal title={t('Share stock in')} component={({ open }) => page(cancel, open)}><ShareStockIn entry={entry} /></Modal> : page(cancel));
  return can('EditOld') ? <CancelEntry entry={entry} component={({ open }) => withShare(open)} /> : withShare();
}

function Detail({ entry: e }: { entry: Entry }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { byId, everyWarehouse, base, can } = workspace;
  const cost = stockCost(e);
  const total = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const count = (n: number, word: string) => `${n} ${t(plural(n, word))}`;
  return <>
    <Summary label={<bdi>{everyWarehouse.find((w) => w.id === e.warehouseId)?.name}</bdi>} end={<span className="amount">{t(dayMonth(e.day))}</span>} value={munn(cost.kg)} unit={t('munn')}
      note={can('SeeMoneyTotals') && <>{t('Total cost')} <span className="amount font-normal">{rs(cost.total)}</span> · <span className="amount font-normal">{rs(cost.perMunn)}</span> {t('per munn')}</>} />

    <h2 className="section"><span>{t('Collected from')}</span><span className="sub">{count(e.pickups.length, 'pick-up')}</span></h2>
    <Panel rows>{e.pickups.map((p, i) => <From key={i} pickup={p} />)}</Panel>

    {e.labourerIds.length > 0 && <>
      <h2 className="section"><span>{t('Labourers')}</span><span className="sub">{t('Weight is shared equally')}</span></h2>
      <Panel rows>{e.labourerIds.map((id) => <Link key={id} to={`/people/${id}`} className="row">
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
  </>;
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
