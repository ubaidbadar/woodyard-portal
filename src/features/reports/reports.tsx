import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { format, parseISO } from 'date-fns';
import { BarChart3, Printer, Share2 } from 'lucide-react';
import { dayMonth, int, munn, rs, rsMinus, today } from '../../data/format';
import { sum, wageFor } from '../../data/model';
import { toEntry, toExpenseType, toTruck } from '../../data/read';
import { monthRange, profitReport, rangeTitle } from '../../data/reports';
import { useLanguage } from '../../i18n/language';
import { Chips, Modal } from '../../ui';
import { DateField } from '../shared/fields';
import Loading from '../shared/loading';
import Page from '../shared/page';
import { Empty, Line, Notice, Panel } from '../shared/parts';
import { moneyFor, useRecords, useWorkspace } from '../workspace/workspace';

type Choice = '0' | '1' | 'custom';

/** Profit of a month or any days, for all or one warehouse, and what it is made of. */
export default function Reports() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const workspace = useWorkspace();
  const { warehouses, byId, business, can } = workspace;
  const [choice, setChoice] = useState<Choice>('0');
  const [dates, setDates] = useState({ from: monthRange(0, today())[0], to: today() });
  const [warehouseId, setWarehouse] = useState('');
  const [from, to] = choice === 'custom' ? (dates.from <= dates.to ? [dates.from, dates.to] : [dates.to, dates.from]) : monthRange(Number(choice), today());
  const days = [['day', '>=', from], ['day', '<=', to]] as ['day', '>=' | '<=', string][];
  const entries = useRecords('entries', toEntry, { where: days });
  const trucks = useRecords('trucks', toTruck, { where: days });
  const types = useRecords('expenseTypes', toExpenseType);
  const month = (back: number) => t(format(parseISO(monthRange(back, today())[0]), 'MMMM'));
  const names = new Map((types.data ?? []).map((type) => [type.id, type.name]));
  const r = entries.data && trucks.data ? profitReport(entries.data, trucks.data, byId, warehouseId, names, (id, kg) => wageFor(byId.get(id), kg, business.kgPerMunn)) : null;
  const profit = can('SeeProfit');
  const total = (amount: number) => moneyFor(workspace, 'SeeMoneyTotals', amount);
  const error = entries.error ?? trucks.error;
  const place = (t2: { warehouseId: string; drops: { buyerId: string }[] }) => `${warehouses.find((w) => w.id === t2.warehouseId)?.city ?? ''} → ${[...new Set(t2.drops.map((d) => byId.get(d.buyerId)?.city).filter(Boolean))].join(', ')}`;

  const text = r && [`Report ${rangeTitle(from, to)}`, '', ...(profit ? [`Sales: ${rs(r.sales)}`, `Profit: ${rsMinus(r.profit)}`, `Expenses: ${rs(r.expenses)}`, `Wages: ${rs(r.wages)}`] : []), `Bought: ${munn(r.boughtKg)} munn`, `Sold: ${munn(r.soldKg)} munn`].join('\n');
  return <Page title={t('Reports')} subtitle={rangeTitle(from, to)} menu={[
    can('Export') && { label: t('Print or save PDF'), icon: Printer, onClick: () => void navigate(`/reports/business?from=${from}&to=${to}`) },
    text ? { label: t('Share on WhatsApp'), icon: Share2, onClick: () => window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener') } : null,
    { label: t('Stock report'), icon: BarChart3, onClick: () => void navigate('/reports/stock') },
  ]}>
    <div className="flex flex-wrap justify-between gap-3">
      <Chips label={t('Period')} options={[['0', month(0)], ['1', month(1)], ['custom', t('Custom')]] as const} value={choice} onChange={setChoice} />
      {warehouses.length > 1 && <Chips label={t('Warehouse')} options={[['', t('All warehouses')] as const, ...warehouses.map((w) => [w.id, w.city || w.name] as const)]} value={warehouseId} onChange={setWarehouse} />}
    </div>
    {choice === 'custom' && <div className="grid max-w-md grid-cols-2 gap-3"><DateField label={t('From')} value={dates.from} onText={(day) => day && setDates({ ...dates, from: day })} /><DateField label={t('To')} value={dates.to} onText={(day) => day && setDates({ ...dates, to: day })} /></div>}
    {error ? <Notice tone="bad">{error}</Notice> : !r ? <Loading shape="cards" /> : <>
      {profit && <div className="grid gap-4 desk:grid-cols-[1.6fr_1fr]">
        <section className="banner flex flex-col">
          <p className="text-sm">{t(r.profit >= 0 ? 'Profit' : 'Loss')} · <bdi>{choice === 'custom' ? rangeTitle(from, to) : month(Number(choice))}</bdi></p>
          <p className="amount text-start text-4xl font-extrabold tracking-tight">{rsMinus(r.profit)}</p>
          <Weeks values={r.weekly} />
        </section>
        <Panel title={t('How the profit is made')}>
          <div className="space-y-2.5">
            <Line label={`${t('Sales')} · ${munn(r.soldKg)} ${t('munn')}`} value={rs(r.sales)} />
            <Line label={t('Sawdust cost')} value={'− ' + int(r.sawdust)} />
            <Line label={t('Loading, rent and truck costs')} value={'− ' + int(r.truckCosts)} />
            <Line label={t('Expenses')} value={'− ' + int(r.expenses)} />
            <div className="border-t border-line pt-3"><Line strong label={t(r.profit >= 0 ? 'Profit' : 'Loss')} value={rs(r.profit)} tone={r.profit < 0 ? 'bad' : undefined} /></div>
            <Line label={t('Bought')} value={`${munn(r.boughtKg)} ${t('munn')} · ${rs(r.bought)}`} />
            <Line label={`${t('Labour wages')} (${r.labourers})`} value={rs(r.wages)} />
          </div>
        </Panel>
      </div>}
      <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-[1.6fr_1fr]">
        {profit && <Panel title={t('Profit by truck')}>
          {r.trucks.length === 0 ? <Empty icon={BarChart3} title={t('No trucks yet')} /> : <table className="table">
            <thead><tr><th>{t('Truck')}</th><th className="max-tab:hidden">{t('Route')}</th><th className="end max-tab:hidden">{t('Sale')}</th><th className="end">{t('Profit')}</th></tr></thead>
            <tbody>{[...r.trucks].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 30).map((x) => <tr key={x.id}>
              <td><Link className="font-bold text-ink hover:text-accent" to={`/trucks/${x.id}`}>{x.number}</Link><span className="sub"><bdi>{dayMonth(x.day)}</bdi><span className="tab:hidden"> · {t('sale')} {int(x.sale)}</span></span></td>
              <td className="max-tab:hidden">{place(x)}</td><td className="end max-tab:hidden"><span className="amount font-normal">{int(x.sale)}</span></td>
              <td className="end"><span className={`amount ${x.profit >= 0 ? 'good' : 'bad'}`}>{x.profit < 0 && '−'}{int(Math.abs(x.profit))}</span></td>
            </tr>)}</tbody>
          </table>}
        </Panel>}
        <Panel title={t('Purchase by city')}>
          {r.byCity.length === 0 ? <Empty icon={BarChart3} title={t('No stock collected')} /> : <table className="table">
            <thead><tr><th>{t('City')}</th><th className="end">{t('Munn')}</th><th className="end">{t('Amount')}</th></tr></thead>
            <tbody>{r.byCity.map((c) => <tr key={c.city}><td>{c.city}</td><td className="end"><span className="amount font-normal">{munn(c.kg)}</span></td><td className="end whitespace-nowrap"><span className="amount font-normal">{total(c.bill)}</span></td></tr>)}</tbody>
            <tfoot><tr><td>{t('Total')}</td><td className="end"><span className="amount">{munn(sum(r.byCity, (c) => c.kg))}</span></td><td className="end whitespace-nowrap"><span className="amount">{total(sum(r.byCity, (c) => c.bill))}</span></td></tr></tfoot>
          </table>}
        </Panel>
      </div>
      <Panel title={t('More reports')}>
        <div className="flex flex-wrap gap-2">
          <Link className="chip" to="/reports/stock">{t('Stock report')}</Link>
          {can('Export') && <Link className="chip" to="/reports/business">{t('Business report')}</Link>}
          <Figures title="Purchase by workshop" rows={r.byWorkshop.map((w) => [w.name, `${munn(w.kg)} ${t('munn')} · ${total(w.bill)}`])} />
          <Figures title="Sales by buyer" rows={r.byBuyer.map(([name, amount]) => [name, total(amount)])} />
          {warehouses.length > 1 && <Figures title="Stock by warehouse" rows={warehouses.map((w) => [w.name, `${munn(w.stockKg)} ${t('munn')}`])} />}
          <Figures title="Expenses by type" rows={r.byType.map(([name, amount]) => [t(name), total(amount)])} />
          {(can('SeeBuyerBalances') || can('SeeAdvance')) && <Link className="chip" to="/balances">{t('Balances')}</Link>}
          <Link className="chip" to="/slips">{t('Slips and photos')}</Link>
        </div>
      </Panel>
    </>}
  </Page>;
}

/** Truck profit of each week as bars; a week that lost money shows its number without a bar. */
function Weeks({ values }: { values: number[] }) {
  const { t } = useLanguage();
  const top = Math.max(1, ...values);
  return <div className="mt-auto grid grid-cols-4 gap-4 pt-6 desk:gap-10">
    {values.map((value, i) => <div key={i} className="flex h-36 flex-col items-center justify-end gap-1.5 text-center">
      <span className="amount text-[0.8125rem]">{value < 0 && '−'}{int(Math.abs(value))}</span>
      <span aria-hidden="true" className="w-full max-w-16 rounded-control bg-on-accent/35" style={{ height: `${Math.max(2, (Math.max(0, value) / top) * 90)}px` }} />
      <span className="text-[0.8125rem]">{t('Week')} {i + 1}</span>
    </div>)}
  </div>;
}

function Figures({ title, rows }: { title: string; rows: [string, string][] }) {
  const { t } = useLanguage();
  return <Modal title={t(title)} component={({ open }) => <button className="chip" onClick={open}>{t(title)}</button>}>
    <div className="space-y-2.5">{rows.length ? rows.map(([label, value]) => <Line key={label} label={label} value={value} />) : <p className="text-sm text-muted">{t('Nothing in this period.')}</p>}</div>
  </Modal>;
}
