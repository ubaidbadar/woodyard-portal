import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Check, Printer, Warehouse } from 'lucide-react';
import { rs, rsMinus, today } from '../../data/format';
import { advanceLeft, owedByMe, sum, typeLabel, type Person } from '../../data/model';
import { balancesPrint } from '../../data/print';
import { peopleIn } from '../../data/words';
import { useLanguage } from '../../i18n/language';
import { Card, Modal, SegmentedControl } from '../../ui';
import Page from '../shared/page';
import { Bar, Empty, Face, Panel, RowText } from '../shared/parts';
import { PrintButton } from '../shared/share_parts';
import { useWorkspace } from '../workspace/workspace';

type Tab = 'take' | 'advance' | 'give';
const pathOf = (p: Person) => `/${p.type === 'Workshop' ? 'workshops' : 'people'}/${p.id}`;

/** Who owes whom, in three tabs: buyers to collect from, advances still out, and people to pay. */
export default function Balances() {
  const { t } = useLanguage();
  const [params, setParams] = useSearchParams();
  const { people, byId, can } = useWorkspace();
  const seeBuyers = can('SeeBuyerBalances');
  const seeAdvance = can('SeeAdvance');
  const buyers = people.filter((p) => p.type === 'Buyer' && p.balance > 0).sort((a, b) => b.balance - a.balance);
  const toGive = people.filter((p) => owedByMe(p) > 0).sort((a, b) => owedByMe(b) - owedByMe(a));
  const advances = people.filter((p) => (p.type === 'Workshop' || p.type === 'Labourer') && advanceLeft(p) > 0).sort((a, b) => advanceLeft(b) - advanceLeft(a));
  const tabs = [...(seeBuyers ? [['take', t('To take')] as const] : []), ...(seeAdvance ? [['advance', t('Advance')] as const, ['give', t('To give')] as const] : [])];
  const asked = params.get('tab');
  const tab = tabs.find(([key]) => key === asked)?.[0] ?? tabs[0]![0];
  const print = t('Print or save PDF');
  return <Page title={t('Balances')} actions={can('Export') && <Modal title={print} component={({ open }) => <button type="button" className="btn btn-icon head-icon" aria-label={print} title={print} onClick={open}><Printer aria-hidden="true" /></button>}>
    <PrintButton start="Phone page" fileName={`Balances-${today()}`} build={(words) => {
      const named = peopleIn(byId, words !== null);
      const inWords = (list: Person[]) => list.map((p) => named.get(p.id) ?? p);
      return balancesPrint({ toTake: seeBuyers ? inWords(buyers) : null, toGive: seeAdvance ? inWords(toGive) : null, advances: seeAdvance ? inWords(advances) : null }, words);
    }} /></Modal>}>
    <Total tab={tab} buyers={buyers} advances={advances} toGive={toGive} />
    {tabs.length > 1 && <SegmentedControl<Tab> tone="solid" aria-label={t('Balances')} options={tabs} value={tab} onChange={(next) => setParams({ tab: next }, { replace: true })} />}
    {tab === 'take' ? <ToTake buyers={buyers} /> : tab === 'advance' ? <Advances people={advances} /> : <ToGive people={toGive} />}
  </Page>;
}

/** What a buyer owed before the app, so sold minus received still adds up. */
const earlierOf = (p: Person) => p.balance - (p.sold - p.received);

function Total({ tab, buyers, advances, toGive }: { tab: Tab; buyers: Person[]; advances: Person[]; toGive: Person[] }) {
  const { t } = useLanguage();
  const earlier = sum(buyers, earlierOf);
  const of = (type: Person['type']) => rs(sum(advances.filter((p) => p.type === type), advanceLeft));
  const [label, amount, line] = {
    take: ['Total to take from buyers', sum(buyers, (p) => p.balance), `${t('Sold')} ${rs(sum(buyers, (p) => p.sold))} · ${t('Received')} ${rs(sum(buyers, (p) => p.received))}${earlier ? ` · ${t('Earlier balance')} ${rsMinus(earlier)}` : ''}`] as const,
    advance: ['Advance still given out', sum(advances, advanceLeft), `${t('Workshops')} ${of('Workshop')} · ${t('Labour')} ${of('Labourer')}`] as const,
    give: ['Total you have to give', sum(toGive, owedByMe), t('Wages, truck rent and unpaid bills')] as const,
  }[tab];
  return <section className="banner p-4!"><p className="text-sm">{t(label)}</p><p className="amount text-start text-[1.75rem] font-extrabold tracking-tight">{rs(amount)}</p><p className="text-[0.8125rem]"><bdi>{line}</bdi></p></section>;
}

const Heading = ({ title, note }: { title: string; note: string }) => { const { t } = useLanguage(); return <h2 className="section"><span>{t(title)}</span><span className="sub">{t(note)}</span></h2>; };

function ToTake({ buyers }: { buyers: Person[] }) {
  const { t } = useLanguage();
  if (!buyers.length) return <Empty icon={Check} title={t('Nobody owes you')} text={t('When you send a truck, the buyer shows here until they pay.')} />;
  return <>
    <Heading title="Buyers" note="Green bar = received" />
    {buyers.map((p) => <ProgressCard key={p.id} p={p} label="To take" amount={p.balance} tone="good" part={p.sold > 0 ? p.received / p.sold : 0}
      figures={[['Sold', p.sold], ['Received', p.received], ...(earlierOf(p) ? [['Earlier balance', earlierOf(p)] as const] : []), ['Still to take', p.balance]]} />)}
  </>;
}

function Advances({ people }: { people: Person[] }) {
  const { t } = useLanguage();
  if (!people.length) return <Empty icon={Check} title={t('No advance given out')} />;
  const groups = [['Workshop', 'Workshops', 'Cut from their sawdust bills', 'Used in bills'], ['Labourer', 'Labourers', 'Cut when you pay wages', 'Cut from wages']] as const;
  return <>{groups.map(([type, title, note, used]) => {
    const list = people.filter((p) => p.type === type);
    return list.length > 0 && <div key={type} className="space-y-3"><Heading title={title} note={note} />
      {list.map((p) => <ProgressCard key={p.id} p={p} label="Advance left" amount={advanceLeft(p)} tone="text-accent" part={p.advanceGiven > 0 ? advanceLeft(p) / p.advanceGiven : 0}
        figures={[['Given', p.advanceGiven], [used, p.advanceUsed], ['Left', advanceLeft(p)]]} />)}</div>;
  })}</>;
}

/** A name with the main figure beside it, a bar, and the figures behind it. */
function ProgressCard({ p, label, amount, tone, part, figures }: { p: Person; label: string; amount: number; tone: string; part: number; figures: (readonly [string, number])[] }) {
  const { t } = useLanguage();
  return <Card padding="none"><Link to={pathOf(p)} className="block space-y-2.5 rounded-card p-3.5 transition-colors hover:bg-tint">
    <span className="flex items-center gap-3"><Face name={p.name} photo={p.photo} type={p.type} /><RowText title={p.name} detail={p.city} />
      <span className="text-end"><span className="sub">{t(label)}</span><span className={`amount text-[1.0625rem] ${tone}`}>{rs(amount)}</span></span></span>
    <Bar part={part} />
    <span className="grid auto-cols-fr grid-flow-col gap-2">{figures.map(([name, value], i) => <span key={name} className="min-w-0"><span className="sub text-xs">{t(name)}</span><span className={`amount block text-start text-sm ${i === figures.length - 1 ? tone : 'text-ink'}`}>{rsMinus(value)}</span></span>)}</span>
  </Link></Card>;
}

function ToGive({ people }: { people: Person[] }) {
  const { t } = useLanguage();
  const { warehouses, can } = useWorkspace();
  const rents = warehouses.filter((w) => w.rent > 0);
  if (!people.length && !rents.length) return <Empty icon={Check} title={t('You owe nobody')} text={t('Wages, rent and unpaid bills show here.')} />;
  const row = (id: string, to: string, face: ReactNode, name: string, note: string, amount: number) => <Link key={id} to={to} className="row">{face}<RowText title={name} detail={note} /><span className="amount bad text-[0.9375rem]">{rs(amount)}</span></Link>;
  return <>
    <Heading title="Who to pay" note="Tap to pay" />
    <Panel className="py-1.5!">
      {people.map((p) => row(p.id, !can('AddMoney') ? pathOf(p) : p.type === 'Labourer' ? `/wages/${p.id}` : `/money-out?person=${p.id}`, <Face name={p.name} photo={p.photo} type={p.type} />, p.name, [t(typeLabel[p.type]), p.city].filter(Boolean).join(' · '), owedByMe(p)))}
      {rents.map((w) => row(w.id, can('AddExpenses') ? `/expense?warehouse=${w.id}` : `/warehouses/${w.id}`, <span className="icon-tile"><Warehouse aria-hidden="true" /></span>, w.name, t('Monthly rent · reminder, not in total'), w.rent))}
    </Panel>
  </>;
}
