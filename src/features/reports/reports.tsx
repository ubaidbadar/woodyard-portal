import { useState } from 'react';
import { useNavigate } from 'react-router';
import { format, parseISO } from 'date-fns';
import { ArrowDownToLine, BarChart3, Camera, ChevronRight, FileDown, FileText, HandCoins, MapPin, ReceiptText, TrendingUp, Truck as TruckIcon, Upload, Users, type LucideIcon } from 'lucide-react';
import { dayMonth, int, munn, plural, rs, rsMinus, today } from '../../data/format';
import { wageFor } from '../../data/model';
import { toExpenseType, toTruck } from '../../data/read';
import { monthRange, profitReport, rangeTitle } from '../../data/reports';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal, Select } from '../../ui';
import { DateField } from '../shared/fields';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Line, Metric, Notice, Panel, RowText } from '../shared/parts';
import { MenuRow } from '../workspace/more';
import { usePane } from '../workspace/panes';
import { moneyFor, useEntries, useRecords, useWorkspace } from '../workspace/workspace';
import IconButton from '../shared/icon_button';

type Choice = '0' | '1' | '2' | 'custom';

/** Profit of a month or any days, for all or one warehouse, and what it is made of. */
export default function Reports() {
  const { t } = useLanguage();
  const beside = usePane().open.startsWith('/reports/');
  const workspace = useWorkspace();
  const { warehouses, byId, business, can } = workspace;
  const [choice, setChoice] = useState<Choice>('0');
  const [dates, setDates] = useState({ from: monthRange(0, today())[0], to: today() });
  const [warehouseId, setWarehouse] = useState('');
  const [from, to] = choice === 'custom' ? (dates.from <= dates.to ? [dates.from, dates.to] : [dates.to, dates.from]) : monthRange(Number(choice), today());
  const days = [['day', '>=', from], ['day', '<=', to]] as ['day', '>=' | '<=', string][];
  const entries = useEntries({ where: days });
  const trucks = useRecords('trucks', toTruck, { where: days });
  const types = useRecords('expenseTypes', toExpenseType);
  const month = (back: number) => t(format(parseISO(monthRange(back, today())[0]), 'MMMM'));
  const names = new Map((types.data ?? []).map((type) => [type.id, type.name]));
  const r = entries.data && trucks.data ? profitReport(entries.data, trucks.data, byId, warehouseId, names, (id, kg) => wageFor(byId.get(id), kg, business.kgPerMunn)) : null;
  const profit = can('SeeProfit');
  const total = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const error = entries.error ?? trucks.error;

  const pdf = t('Print or save PDF');
  return <Page title={t('Reports')} back="/more" subtitle={rangeTitle(from, to)} actions={can('Export') && <IconButton icon={FileDown} to={`/reports/business?from=${from}&to=${to}`} label={pdf} />}>
    <Chips label={t('Period')} options={[['0', month(0)], ['1', month(1)], ['2', month(2)], ['custom', t('Custom')]] as const} value={choice} onChange={setChoice} />
    {choice === 'custom' && <div className="grid grid-cols-2 gap-3"><DateField label={t('From')} value={dates.from} onText={(day) => day && setDates({ ...dates, from: day })} /><DateField label={t('To')} value={dates.to} onText={(day) => day && setDates({ ...dates, to: day })} /></div>}
    {warehouses.length > 1 && <Select aria-label={t('Warehouse')} value={warehouseId} options={[{ value: '', label: t('All warehouses') }, ...warehouses.map((w) => ({ value: w.id, label: w.name || w.city }))]} onChange={(event) => setWarehouse(event.target.value)} />}
    {error ? <Notice tone="bad">{error}</Notice> : !r ? <Loading shape="cards" /> : <>
      {profit && <section className="banner">
        <p className="text-sm">{t(r.profit >= 0 ? 'Profit' : 'Loss')} · <bdi>{choice === 'custom' ? rangeTitle(from, to) : month(Number(choice))}</bdi></p>
        <p className="amount text-start text-4xl font-extrabold tracking-tight">{rsMinus(r.profit)}</p>
        <p className="text-[0.8125rem]">{t('After sawdust cost, labour, trucks and expenses')}</p>
        <Weeks values={r.weekly} />
      </section>}
      <div className="grid grid-cols-2 gap-2.5">
        <Metric small label={t('Bought')} value={`${munn(r.boughtKg)} ${t('munn')}`} note={total(r.bought)} />
        <Metric small label={t('Sold')} value={`${munn(r.soldKg)} ${t('munn')}`} note={total(r.sales)} />
        <Metric small label={t('Expenses')} value={total(r.expenses)} note={r.byType.slice(0, 3).map(([name]) => t(name)).join(', ')} />
        <Metric small label={t('Wages')} value={total(r.wages)} note={`${r.labourers} ${t(plural(r.labourers, 'labourer'))}`} />
      </div>
      <Panel className="py-1.5!">
        <MenuRow to="/day-book" icon={FileText} title={t('Day book')} />
        {profit && <Figures icon={TrendingUp} title="How the profit is made" rows={[
          [`${t('Sales')} · ${munn(r.soldKg)} ${t('munn')}`, rs(r.sales)], [t('Sawdust cost'), `− ${rs(r.sawdust)}`], [t('Loading, rent and truck costs'), `− ${rs(r.truckCosts)}`], ...(r.shared > 0 ? [[t("Partners' shares"), `− ${rs(r.shared)}`] as [string, string]] : []), [t('Expenses'), `− ${rs(r.expenses)}`], [t(r.profit >= 0 ? 'Profit' : 'Loss'), rs(r.profit)]]} />}
        {profit && <TruckProfits trucks={r.trucks} />}
        <Figures icon={ArrowDownToLine} title="Purchase by workshop" rows={r.byWorkshop.map((w) => [w.name, `${munn(w.kg)} ${t('munn')} · ${total(w.bill)}`])} />
        <Figures icon={MapPin} title="Purchase by city" rows={r.byCity.map((c) => [c.city, `${munn(c.kg)} ${t('munn')} · ${total(c.bill)}`])} />
        <Figures icon={Upload} title="Sales by buyer" rows={r.byBuyer.map(([name, amount]) => [name, total(amount)])} />
        <Figures icon={ReceiptText} title="Expenses by type" rows={r.byType.map(([name, amount]) => [t(name), total(amount)])} />
        {can('SeeAdvance') && <><MenuRow to="/balances?tab=give" icon={Users} title={t('Labour and wages')} /><MenuRow to="/balances?tab=advance" icon={HandCoins} title={t('Advances given (workshops and labour)')} /></>}
        <MenuRow to="/reports/stock" icon={BarChart3} title={t('Stock report')} replace={beside} />
        {can('Export') && <MenuRow to="/reports/business" icon={FileDown} title={t('Business report')} replace={beside} />}
        <MenuRow to="/slips" icon={Camera} title={t('All slips and photos')} />
      </Panel>
    </>}
  </Page>;
}

/** Truck profit of each week as bars; a week that lost money shows its number without a bar. */
function Weeks({ values }: { values: number[] }) {
  const { t } = useLanguage();
  const top = Math.max(1, ...values);
  return <div className="mt-auto grid grid-cols-4 gap-2.5 pt-3">
    {values.map((value, i) => <div key={i} className="flex h-30 flex-col items-center justify-end gap-1.5 text-center">
      <span className="amount text-[0.8125rem]">{value < 0 && '−'}{int(Math.abs(value))}</span>
      <span aria-hidden="true" className="w-full max-w-16 rounded-control bg-on-accent/35" style={{ height: `${Math.max(2, (Math.max(0, value) / top) * 70)}px` }} />
      <span className="text-[0.8125rem]">{t('Week')} {i + 1}</span>
    </div>)}
  </div>;
}

const look = 'row min-h-15';
const Inside = ({ icon: Icon, title }: { icon: LucideIcon; title: string }) => <><span className="icon-tile"><Icon aria-hidden="true" /></span><span className="flex-1 font-semibold text-ink">{title}</span><ChevronRight aria-hidden="true" className="flip text-muted" /></>;

/** A line that shows its figures in a pop-up. */
function Figures({ icon, title, rows }: { icon: LucideIcon; title: string; rows: [string, string][] }) {
  const { t } = useLanguage();
  return <Modal title={t(title)} component={({ open }) => <button type="button" className={look} onClick={open}><Inside icon={icon} title={t(title)} /></button>}>
    <div className="space-y-2.5">{rows.length ? rows.map(([label, value]) => <Line key={label} label={label} value={value} />) : <p className="text-sm text-muted">{t('Nothing in this period.')}</p>}</div>
  </Modal>;
}

/** Every truck of the period with what it brought; one opens its page. */
function TruckProfits({ trucks }: { trucks: { id: string; number: string; day: string; sale: number; profit: number }[] }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  return <Modal title={t('Profit by truck')} component={({ open }) => <button type="button" className={look} onClick={open}><Inside icon={TruckIcon} title={t('Profit by truck')} /></button>}>
    {(close) => trucks.length === 0 ? <p className="text-sm text-muted">{t('No trucks yet')}</p> : [...trucks].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 50).map((x) => <button key={x.id} type="button" className="row" onClick={() => { close(); void navigate(`/trucks/${x.id}`); }}>
      <RowText title={<bdi>{x.number}</bdi>} detail={<bdi>{dayMonth(x.day)} · {t('sale')} {rs(x.sale)}</bdi>} /><span className={`amount text-sm ${x.profit >= 0 ? 'good' : 'bad'}`}>{rsMinus(x.profit)}</span></button>)}
  </Modal>;
}
