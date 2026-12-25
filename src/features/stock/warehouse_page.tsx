import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeftRight, Pencil, Scale, Warehouse as WarehouseIcon } from 'lucide-react';
import { dayMonth, munn, num, rs, signedMunn, today } from '../../data/format';
import { KG_PER_MUNN, sum, type Entry, type Warehouse } from '../../data/model';
import { seenFrom } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { EntryRow } from '../records/entry_parts';
import Page from '../shared/page';
import { Empty, Metric, Panel, QueryState } from '../shared/parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';
import WarehouseFace from './warehouse_face';

/** One warehouse: its photo, name and address on top, what is in it, this month, and every movement. */
export default function WarehousePage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { warehouses, everyWarehouse, can } = useWorkspace();
  const w = warehouses.find((item) => item.id === id);
  if (!w) return <Page title={t('Warehouses')} back="/warehouses"><Empty icon={WarehouseIcon} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to="/warehouses" className="btn btn-outline">{t('Show all')}</Link></Empty></Page>;
  const map = w.pin || [w.address, w.city].filter(Boolean).join(', ');
  const icon = (to: string, label: string, Icon: typeof Scale) => <Link to={to} className="btn btn-icon head-icon" aria-label={t(label)} title={t(label)}><Icon aria-hidden="true" /></Link>;
  return <Page title={w.name || w.city} back="/warehouses" lead={<WarehouseFace warehouse={w} />}
    subtitle={<>{[w.city, w.address].filter(Boolean).join(' · ')}{(w.pin || w.address) && <> · <a className="font-semibold text-accent hover:underline" href={`https://www.google.com/maps?q=${encodeURIComponent(map)}`} target="_blank" rel="noreferrer">{t('Map')}</a></>}</>}
    actions={<>{can('MoveStock') && icon(`/correct-stock?warehouse=${w.id}`, 'Correct stock', Scale)}{can('ManageStaff') && icon(`/warehouses/${w.id}/edit`, 'Edit warehouse', Pencil)}</>}>
    <StockBanner w={w} />
    {can('MoveStock') && everyWarehouse.length > 1 && <Link className="btn btn-primary btn-large" to={`/move-stock?from=${w.id}`}><ArrowLeftRight aria-hidden="true" />{t('Move stock')}</Link>}
    <Movements key={w.id} w={w} />
  </Page>;
}

function StockBanner({ w }: { w: Warehouse }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  return <section className="banner" aria-label={t('In stock')}>
    <p className="text-sm font-semibold">{t('In stock')} · {w.city || w.name}</p>
    <p className="flex flex-wrap items-baseline gap-x-2"><span className="amount text-4xl font-extrabold tracking-tight">{munn(w.stockKg)}</span><span className="font-bold">{t('munn')}</span><span className="amount ms-auto text-[0.8125rem] font-semibold">= {num(w.stockKg)} {t('kg')}</span></p>
    <div className="mt-3 border-t border-on-accent/28 pt-3">
      <p className="flex items-baseline justify-between gap-3"><span className="text-sm font-semibold">{t('Stock value')}</span><span className="amount text-xl font-extrabold">{moneyFor(workspace, 'SeeMoneyTotals', (w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn)}</span></p>
      {workspace.can('SeeRates') && <p className="text-end text-[0.8125rem]">{rs(w.avgCostPerMunn)} {t('per munn average')}</p>}
    </div>
  </section>;
}

/** This month's figures and the list, which read the same entries. */
function Movements({ w }: { w: Warehouse }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const month = today().slice(0, 7);
  const [shown, setShown] = useState(20);
  const counters = useDocument(`${workspace.base}/warehouseMonths/${w.id}_${month}`, (d) => d as { id: string; inKg?: number; outKg?: number });
  const own = useEntries({ where: [['warehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 200 });
  const arrived = useEntries({ where: [['toWarehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 50 });
  const costs = -sum((own.data ?? []).filter((e) => e.kind === 'Expense' && e.status !== 'Cancelled' && e.day.startsWith(month)), (e) => e.amount);
  const moved = (label: string, kg: number) => <Metric small label={t(label)} value={kg ? signedMunn(kg) : '0'} tone={kg > 0 ? 'good' : kg < 0 ? 'bad' : undefined} loading={counters.loading} note={t('munn')} />;
  return <>
    <div className="grid grid-cols-3 gap-2.5">
      {moved('In this month', counters.data?.inKg ?? 0)}
      {moved('Out this month', -(counters.data?.outKg ?? 0))}
      <Metric small label={t('Costs')} value={moneyFor(workspace, 'SeeMoneyTotals', costs)} loading={own.loading} note={t('this month')} />
    </div>
    <Panel title={t('Stock movements')} action={<span className="sub">{t('in munn')}</span>}>
      <QueryState query={own} shape="lines">{(mine) => {
        // Both lists come newest first; the stock after each one is worked back from what is there now.
        const list = [...mine, ...(arrived.data ?? [])].sort((a, b) => b.day.localeCompare(a.day)).map((e) => seenFrom(e, w.id)).filter((e) => e.weightKg !== 0);
        const rows: { entry: Entry; after: number }[] = [];
        let now = w.stockKg;
        for (const entry of list) {
          rows.push({ entry, after: now });
          if (entry.status !== 'Cancelled') now -= entry.weightKg;
        }
        if (!rows.length) return <Empty icon={WarehouseIcon} title={t('No movements yet')} text={t('Stock in, trucks and moves for this warehouse show here.')} />;
        return <>
          {rows.slice(0, shown).map(({ entry, after }) => <EntryRow key={entry.id} entry={entry} when={entry.day === today() ? t('Today') : dayMonth(entry.day)}>
            <span className={`amount block text-sm ${entry.weightKg > 0 ? 'good' : 'bad'}`}>{signedMunn(entry.weightKg)}</span>
            <span className="sub text-xs">{t('After')} <span className="amount font-normal">{munn(after)}</span></span>
          </EntryRow>)}
          {rows.length > shown && <button className="btn btn-ghost mt-2 w-full" onClick={() => setShown(shown + 40)}>{t('Show more')}</button>}
        </>;
      }}</QueryState>
    </Panel>
  </>;
}
