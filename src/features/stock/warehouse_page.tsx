import { Link, useParams } from 'react-router';
import { ArrowLeftRight, Pencil, Scale, Warehouse as WarehouseIcon } from 'lucide-react';
import { dayMonth, munn, num, rs, signedMunn, today } from '../../data/format';
import { KG_PER_MUNN, sum, type Entry, type Warehouse } from '../../data/model';
import { seenFrom } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { EntryRow } from '../records/entry_parts';
import Page from '../shared/page';
import { EndFigure, Empty, Figures, Panel, QueryState, signTone, Summary } from '../shared/parts';
import { moneyFor, useEntries, useWorkspace } from '../workspace/workspace';
import WarehouseFace from './warehouse_face';
import IconButton from '../shared/icon_button';
import LongList from '../shared/long_list';

/** One warehouse: its photo, name and address on top, what is in it, this month, and every movement. */
export default function WarehousePage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { warehouses, everyWarehouse, can } = useWorkspace();
  const w = warehouses.find((item) => item.id === id);
  if (!w) return <Page title={t('Warehouses')} back="/warehouses"><Empty icon={WarehouseIcon} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to="/warehouses" className="btn btn-outline">{t('Show all')}</Link></Empty></Page>;
  const map = [w.address, w.city].filter(Boolean).join(', ');
  const icon = (to: string, label: string, Icon: typeof Scale) => <IconButton icon={Icon} to={to} label={t(label)} />;
  return <Page title={w.name || w.city} back="/warehouses" lead={<WarehouseFace warehouse={w} />}
    subtitle={<>{[w.city, w.address].filter(Boolean).join(' · ')}{w.address && <> · <a className="font-semibold text-accent hover:underline" href={`https://www.google.com/maps?q=${encodeURIComponent(map)}`} target="_blank" rel="noreferrer">{t('Map')}</a></>}</>}
    actions={<>{can('MoveStock') && icon(`/correct-stock?warehouse=${w.id}`, 'Correct stock', Scale)}{can('ManageStaff') && icon(`/warehouses/${w.id}/edit`, 'Edit warehouse', Pencil)}</>}>
    <StockCard w={w} />
    {can('MoveStock') && everyWarehouse.length > 1 && <Link className="btn btn-primary btn-large" to={`/move-stock?from=${w.id}`}><ArrowLeftRight aria-hidden="true" />{t('Move stock')}</Link>}
    <Movements key={w.id} w={w} />
  </Page>;
}

function StockCard({ w }: { w: Warehouse }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  return <Summary label={`${t('In stock')} · ${w.city || w.name}`} value={munn(w.stockKg)} unit={t('munn')} note={`= ${num(w.stockKg)} ${t('kg')}`}>
    <Figures list={[[t('Stock value'), moneyFor(workspace, 'SeeMoneyTotals', (w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn)], ...(workspace.can('SeeRates') ? [[t('Average per munn'), rs(w.avgCostPerMunn)] as const] : [])]} />
  </Summary>;
}

/** This month's figures and the list, which read the same entries. */
function Movements({ w }: { w: Warehouse }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const month = today().slice(0, 7);
  const counters = useDocument(`${workspace.base}/warehouseMonths/${w.id}_${month}`, (d) => d as { id: string; inKg?: number; outKg?: number });
  const own = useEntries({ where: [['warehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 200 });
  const arrived = useEntries({ where: [['toWarehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 50 });
  const costs = -sum((own.data ?? []).filter((e) => e.kind === 'Expense' && e.status !== 'Cancelled' && e.day.startsWith(month)), (e) => e.amount);
  const figure = (label: string, value: string, loading: boolean, tone = 'text-ink') => <p className="min-w-0 border-line text-note text-muted not-first:border-s not-first:ps-2.5">{t(label)}
    <b className={`amount block text-start text-sm ${tone}`}>{loading ? <span className="skeleton inline-block h-[0.8em] w-12 max-w-full align-middle" /> : value}</b></p>;
  const [came, went] = [counters.data?.inKg ?? 0, counters.data?.outKg ?? 0];
  return <>
    <Card className="grid grid-cols-3 gap-2.5">
      {figure('In this month', came ? signedMunn(came) : '0', counters.loading, came > 0 ? 'text-credit' : undefined)}
      {figure('Out this month', went ? signedMunn(-went) : '0', counters.loading, went > 0 ? 'text-debit' : undefined)}
      {figure('Costs', moneyFor(workspace, 'SeeMoneyTotals', costs), own.loading)}
    </Card>
    <Panel rows title={t('Stock movements')} action={<span className="sub">{t('in munn')}</span>}>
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
        return <LongList items={rows} first={20}>{({ entry, after }) => <EntryRow key={entry.id} entry={entry} when={entry.day === today() ? t('Today') : dayMonth(entry.day)}>
            <EndFigure value={signedMunn(entry.weightKg)} tone={signTone(entry.weightKg)} note={<>{t('After')} <span className="amount font-normal">{munn(after)}</span></>} />
          </EntryRow>}</LongList>;
      }}</QueryState>
    </Panel>
  </>;
}
