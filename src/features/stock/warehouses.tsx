import { Link } from 'react-router';
import { ChevronRight, Plus, Warehouse as WarehouseIcon } from 'lucide-react';
import { munn, plural, rs } from '../../data/format';
import { KG_PER_MUNN, sum, type Warehouse } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import Page from '../shared/page';
import { Bar, Empty, Metric, RowText } from '../shared/parts';
import { usePane } from '../workspace/panes';
import { moneyFor, useWorkspace } from '../workspace/workspace';
import WarehouseFace from './warehouse_face';
import IconButton from '../shared/icon_button';

/** All of them: the total, then a card for each with its share of the stock. */
export default function Warehouses() {
  const { t } = useLanguage();
  const workspace = useWorkspace();
  const { warehouses, can } = workspace;
  const total = sum(warehouses, (w) => Math.max(0, w.stockKg));
  const worth = sum(warehouses, (w) => (w.stockKg / KG_PER_MUNN) * w.avgCostPerMunn);
  const add = t('Add warehouse');
  return <Page title={t('Warehouses')} back="/more" actions={can('ManageStaff') && <IconButton icon={Plus} to="/warehouses/new" label={add} />}>
    {!warehouses.length ? <Empty icon={WarehouseIcon} title={t('No warehouses yet')} text={t('City, name, who is in charge')}>
      {can('ManageStaff') && <Link to="/warehouses/new" className="btn btn-primary mt-2">{add}</Link>}
    </Empty> : <>
      <div className="grid grid-cols-2 gap-2.5">
        <Metric label={t('All warehouses')} value={`${munn(total)} ${t('munn')}`} note={`${warehouses.length} ${t(plural(warehouses.length, 'warehouse'))}`} />
        <Metric label={t('Stock value')} value={moneyFor(workspace, 'SeeMoneyTotals', worth, rs)} note={t('all warehouses')} />
      </div>
      {warehouses.map((w) => <WarehouseCard key={w.id} warehouse={w} share={total ? Math.max(0, w.stockKg) / total : 0} />)}
    </>}
  </Page>;
}

function WarehouseCard({ warehouse: w, share }: { warehouse: Warehouse; share: number }) {
  const { t } = useLanguage();
  const { open } = usePane();
  const to = `/warehouses/${w.id}`;
  return <Link to={to} replace={open.startsWith('/warehouses/')} aria-current={open === to || undefined} className="block space-y-3 rounded-card border-2 border-transparent bg-surface px-4 py-3.5 shadow-card transition-colors hover:bg-tint aria-[current=true]:border-action">
    <span className="flex items-center gap-3">
      <WarehouseFace warehouse={w} />
      <RowText title={w.name || w.city} detail={[w.city, `${t('In charge')}: ${w.inCharge || t('Owner')}`].filter(Boolean).join(' · ')} />
      <ChevronRight aria-hidden="true" className="flip text-muted" />
    </span>
    <span className="flex items-baseline justify-between gap-3"><span className="text-ink"><span className="amount text-[1.75rem] leading-snug font-extrabold">{munn(w.stockKg)}</span> <span className="text-sm text-muted">{t('munn')}</span></span>
      <span className="sub">{Math.round(share * 100)}% {t('of all stock')}</span></span>
    <Bar part={share} />
  </Link>;
}
