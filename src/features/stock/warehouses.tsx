import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeftRight, MapPin, Pencil, Plus, Scale, Warehouse as WarehouseIcon } from 'lucide-react';
import { dayMonth, munn, plural, rs, signedMunn, today } from '../../data/format';
import { KG_PER_MUNN, sum, type Entry, type Warehouse } from '../../data/model';
import { seenFrom, toEntry } from '../../data/read';
import useDocument from '../../hooks/useDocument';
import { useLanguage } from '../../i18n/language';
import { EntryLink } from '../records/entry_parts';
import Page from '../shared/page';
import { Bar, Empty, Metric, Panel, QueryState } from '../shared/parts';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';

export default function Warehouses() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const workspace = useWorkspace();
  const { warehouses, can } = workspace;
  const total = sum(warehouses, (w) => Math.max(0, w.stockKg));
  const worth = sum(warehouses, (w) => (w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn);
  const open = warehouses.find((w) => w.id === id) ?? warehouses[0];
  const edit = can('ManageStaff');
  return <Page title={t('Warehouses')} menu={[
    edit && { label: t('Add warehouse'), icon: Plus, onClick: () => void navigate('/warehouses/new') },
    edit && open && { label: `${t('Edit')} ${open.name || open.city}`, icon: Pencil, onClick: () => void navigate(`/warehouses/${open.id}/edit`) },
    edit && { label: t('Units and conversion'), icon: Scale, onClick: () => void navigate('/settings/units') },
  ]}
    subtitle={`${munn(total)} ${t('munn')}${can('SeeMoneyTotals') ? ` · ${rs(worth)}` : ''} · ${warehouses.length} ${t(plural(warehouses.length, 'warehouse'))}`}>
    {!open ? <Panel><Empty icon={WarehouseIcon} title={t('No warehouses yet')} text={t('City, name, who is in charge')}>
      {can('ManageStaff') && <Link to="/warehouses/new" className="btn btn-primary mt-2">{t('Add warehouse')}</Link>}
    </Empty></Panel> : <>
      <div className="grid gap-3 tab:grid-cols-3">
        {warehouses.map((w) => <Link key={w.id} to={`/warehouses/${w.id}`} replace aria-current={(warehouses.length > 1 && w === open) || undefined}
          className="grid grid-cols-[1fr_auto] gap-x-3 rounded-card border-2 border-transparent bg-surface p-4 shadow-card transition-colors hover:border-soft aria-[current=true]:border-action tab:block">
          <span className="min-w-0"><span className="block truncate font-semibold text-ink">{w.name || w.city}</span><span className="sub truncate">{w.inCharge ? `${t('In charge')}: ${w.inCharge}` : w.city}</span></span>
          <span className="my-1 whitespace-nowrap text-ink"><span className="amount text-2xl font-extrabold">{munn(w.stockKg)}</span> <span className="text-sm font-semibold text-muted">{t('munn')}</span></span>
          {warehouses.length > 1 && <span className="col-span-2 mt-1"><Bar part={total ? w.stockKg / total : 0} /></span>}
          {warehouses.length > 1 && <span className="sub mt-1.5 hidden tab:block">{total ? Math.round((Math.max(0, w.stockKg) / total) * 100) : 0}% {t('of all stock')}</span>}
        </Link>)}
      </div>
      <Detail key={open.id} warehouse={open} />
    </>}
  </Page>;
}

function Detail({ warehouse: w }: { warehouse: Warehouse }) {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { can, base, everyWarehouse } = workspace;
  const month = today().slice(0, 7);
  const [shown, setShown] = useState(20);
  const counters = useDocument(`${base}/warehouseMonths/${w.id}_${month}`, (d) => d as { id: string; inKg?: number; outKg?: number });
  const own = useRecords('entries', toEntry, { where: [['warehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 200 });
  const arrived = useRecords('entries', toEntry, { where: [['toWarehouseId', '==', w.id]], order: 'createdAt', descending: true, count: 50 });
  const costs = -sum((own.data ?? []).filter((e) => e.kind === 'Expense' && e.status !== 'Cancelled' && e.day.startsWith(month)), (e) => e.amount);
  return <>
    <div className="grid grid-cols-2 gap-3 desk:grid-cols-4">
      <Metric label={`${t('Stock value')} · ${w.city || w.name}`} value={moneyFor(workspace, 'SeeMoneyTotals', (w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn)} note={can('SeeRates') ? `${rs(w.avgCostPerMunn)} ${t('per munn average')}` : undefined} />
      <Metric label={t('In this month')} value={signedMunn(counters.data?.inKg ?? 0)} loading={counters.loading} note={t('munn')} />
      <Metric label={t('Out this month')} value={signedMunn(-(counters.data?.outKg ?? 0)).replace('+0', '0')} loading={counters.loading} note={t('munn')} />
      <Metric label={t('Costs')} value={moneyFor(workspace, 'SeeMoneyTotals', costs)} loading={own.loading} note={t('this month')} />
    </div>
    <Panel title={`${t('Stock movements')} · ${w.name || w.city}`} action={<div className="flex gap-2 max-tab:w-full">
      {w.pin && <a className="btn btn-outline btn-icon" href={`https://www.google.com/maps?q=${encodeURIComponent(w.pin)}`} target="_blank" rel="noreferrer" aria-label={t('Open map')}><MapPin aria-hidden="true" /></a>}
      {can('MoveStock') && <>{everyWarehouse.length > 1 && <Link className="btn btn-outline max-tab:flex-1 max-tab:px-2 max-tab:text-sm" to={`/move-stock?from=${w.id}`}><ArrowLeftRight aria-hidden="true" />{t('Move stock')}</Link>}
        <Link className="btn btn-outline max-tab:flex-1 max-tab:px-2 max-tab:text-sm" to={`/correct-stock?warehouse=${w.id}`}><Scale aria-hidden="true" />{t('Correct')}</Link></>}
    </div>}>
      <QueryState query={own} shape="table">{(mine) => {
        // Both lists come newest first; the stock after each one is worked back from what is there now.
        const order = [...mine, ...(arrived.data ?? [])].sort((a, b) => b.day.localeCompare(a.day));
        const list = order.map((e) => seenFrom(e, w.id)).filter((e) => e.weightKg !== 0);
        const rows: { entry: Entry; after: number }[] = [];
        let now = w.stockKg;
        for (const entry of list) {
          rows.push({ entry, after: now });
          if (entry.status !== 'Cancelled') now -= entry.weightKg;
        }
        if (!rows.length) return <Empty icon={WarehouseIcon} title={t('No movements yet')} />;
        return <>
          <table className="table">
            <thead><tr><th className="max-tab:hidden">{t('Date')}</th><th>{t('Entry')}</th><th className="end">{t('Munn')}</th><th className="end"><span className="max-tab:hidden">{t('Stock after')}</span><span className="tab:hidden">{t('After')}</span></th></tr></thead>
            <tbody>{rows.slice(0, shown).map(({ entry, after }) => <tr key={entry.id} data-cancelled={entry.status === 'Cancelled' || undefined}>
              <td className="whitespace-nowrap max-tab:hidden"><bdi>{dayMonth(entry.day)}</bdi></td>
              <td><EntryLink entry={entry} /><span className="sub"><span className="tab:hidden"><bdi>{dayMonth(entry.day)}</bdi> · </span><bdi>{entry.detail}</bdi></span></td>
              <td className="end"><span className={`amount ${entry.weightKg > 0 ? 'good' : 'bad'}`}>{signedMunn(entry.weightKg)}</span></td>
              <td className="end"><span className="amount font-semibold">{munn(after)}</span></td>
            </tr>)}</tbody>
          </table>
          {rows.length > shown && <button className="btn btn-ghost mt-2 w-full" onClick={() => setShown(shown + 40)}>{t('Show more')}</button>}
        </>;
      }}</QueryState>
    </Panel>
  </>;
}
