import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Bell, FileText, MessageCircle, Pencil, Phone, Users } from 'lucide-react';
import { rs, waNumber } from '../../data/format';
import { advanceLeft, place, typeLabel, wagesDue, type Permission, type Person } from '../../data/model';
import { useLanguage } from '../../i18n/language';
import { Card } from '../../ui';
import { AddReminder } from '../records/reminders';
import { BottomBar } from '../shared/form_layout';
import Page from '../shared/page';
import { Bar, Empty, Face } from '../shared/parts';
import { useWorkspace } from '../workspace/workspace';
import { PartnerCards, PartnerRecords, readyFor } from './partner_records';
import Records from './person_records';

const isWorkshop = (p: Person) => p.type === 'Workshop';

/** "Buyer · Kasur · 0321 5550199" */
const personLine = (p: Person, t: (text: string) => string) => [p.type === 'Partner' ? t(p.partnerRole === 'Supply' ? 'Supply partner' : 'Collecting partner') : [p.type, ...p.extraTypes].map((k) => t(typeLabel[k])).join(', '), place(p), p.phone].filter(Boolean).join(' · ');

/** One person or workshop, as in the app: what stands between you, the ledger with its tabs, and at the bottom what usually comes next. */
export default function PersonPage({ workshops }: { workshops: boolean }) {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { everyone, can } = useWorkspace();
  const p = everyone.find((person) => person.id === id);
  const base = workshops ? '/workshops' : '/people';
  if (!p) return <Page title={t(workshops ? 'Workshops' : 'People')} back={base}><Empty icon={Users} title={t('Not found')} text={t('It may have been removed, or you do not have access.')}><Link to={base} className="btn btn-outline">{t('Show all')}</Link></Empty></Page>;
  const seen = can(p.type === 'Buyer' ? 'SeeBuyerBalances' : 'SeeAdvance');
  const number = p.phone.replace(/\D/g, '');
  return <AddReminder personId={p.id} component={({ open: remind }) => <Page title={p.name} subtitle={personLine(p, t)} back={base} lead={<Face name={p.name} photo={p.photo} type={p.type} className="size-11 text-sm" />} menu={[
    can('EditPeople') && { label: t('Edit'), icon: Pencil, onClick: () => void navigate(`${base}/${p.id}/edit`) },
    number !== '' && { label: t('Call'), icon: Phone, onClick: () => { window.location.href = `tel:${p.phone}`; } },
    number !== '' && p.whatsapp && { label: t('WhatsApp'), icon: MessageCircle, onClick: () => { window.open(`https://wa.me/${waNumber(p.phone)}`, '_blank', 'noopener'); } },
    can('Export') && seen && { label: t('Share ledger PDF'), icon: FileText, onClick: () => void navigate(`${base}/${p.id}/statement`) },
    { label: t('Remind'), icon: Bell, onClick: remind },
  ]}>
    {seen && (isWorkshop(p) ? <AdvanceCard p={p} /> : p.type === 'Labourer' ? <LabourCards p={p} /> : p.type === 'Partner' ? <PartnerCards p={p} /> : <Owes p={p} />)}
    {p.type === 'Partner' ? <PartnerRecords key={p.id} p={p} seen={seen} /> : <Records key={p.id} p={p} seen={seen} />}
    <Next p={p} />
  </Page>} />;
}

/** The advance a workshop still has, or what you owe it, with a bar and the figures behind it. */
function AdvanceCard({ p }: { p: Person }) {
  const { t } = useLanguage();
  const left = advanceLeft(p);
  const tone = left >= 0 ? 'text-accent' : 'bad';
  const figures = [['Advance given', p.advanceGiven, 'text-ink'], ['Used in bills', p.advanceUsed, 'text-ink'], ['Left', left, tone]] as const;
  return <Card className="space-y-3">
    <p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-sm text-body">{t(left >= 0 ? 'Advance left with' : 'You owe')} <bdi>{p.name}</bdi></span><span className={`amount text-[1.625rem] ${tone}`}>{rs(left)}</span></p>
    <Bar part={p.advanceGiven > 0 ? left / p.advanceGiven : 0} />
    <dl className="grid grid-cols-3 gap-2">{figures.map(([label, amount, look]) => <div key={label} className="min-w-0"><dt className="sub">{t(label)}</dt><dd className={`amount text-start text-sm ${look}`}>{rs(amount)}</dd></div>)}</dl>
    {left >= 0 && <p className="text-[0.8125rem] text-muted">{t('When the bills are more than the advance, it shows "You owe".')}</p>}
  </Card>;
}

function LabourCards({ p }: { p: Person }) {
  const { t } = useLanguage();
  const card = (label: string, amount: number, tone: string, words: string, done: number, all: number) => <Card padding="none" className="min-w-0 space-y-2 p-3.5">
    <p className="text-[0.8125rem] font-semibold text-body">{t(label)}</p>
    <p className={`amount text-start text-2xl font-extrabold ${tone}`}>{rs(amount)}</p>
    <Bar part={all ? done / all : 0} />
    <p className="text-[0.8125rem] text-muted">{t(words)} <span className="amount font-normal">{rs(done)}</span> {t('of')} <span className="amount font-normal">{rs(all)}</span></p>
  </Card>;
  return <div className="grid grid-cols-2 gap-3">
    {card('Wages to pay him', Math.max(0, wagesDue(p)), 'bad', 'Paid', p.wagesSettled, p.wagesEarned)}
    {card('Advance left', Math.max(0, advanceLeft(p)), 'text-accent', 'Cut', p.advanceUsed, p.advanceGiven)}
  </div>;
}

/** Buyers and others: "They owe you Rs 303,600", or the other way round. */
function Owes({ p }: { p: Person }) {
  const { t } = useLanguage();
  const theyOwe = p.type === 'Buyer' ? p.balance >= 0 : p.balance < 0;
  return <section className="banner"><p className="text-sm">{t(p.balance === 0 ? 'Settled' : theyOwe ? 'They owe you' : 'You owe them')}</p>
    <p className="amount text-start text-[2rem] font-extrabold tracking-tight">{rs(p.balance)}</p></section>;
}

interface Step { to: string; label: string; needs: Permission }
/** The bottom bar changes with the type: Give advance, Pay wages, Take payment. */
function Next({ p }: { p: Person }) {
  const { t } = useLanguage();
  const { can } = useWorkspace();
  const advance: Step = { to: `/money-out?person=${p.id}&advance=1`, label: 'Give advance', needs: 'AddMoney' };
  const [first, main]: [Step, Step] = isWorkshop(p) ? [{ to: `/stock-in?workshop=${p.id}`, label: 'Stock in', needs: 'AddStockIn' }, advance]
    : p.type === 'Labourer' ? [advance, { to: `/wages/${p.id}`, label: 'Pay wages', needs: 'AddMoney' }]
      : p.type === 'Buyer' ? [{ to: `/send-truck?buyer=${p.id}`, label: 'Truck', needs: 'SendTrucks' }, { to: `/money-in?person=${p.id}`, label: 'Take payment', needs: 'AddMoney' }]
        : p.type === 'Partner' ? [{ to: `/people/${p.id}/statement`, label: 'Share PDF', needs: 'Export' }, { to: `/money-out?person=${p.id}&amount=${readyFor(p)}`, label: readyFor(p) > 0 ? `${t('Pay')} ${rs(readyFor(p))}` : 'Pay', needs: 'AddMoney' }]
        : [{ to: '/expense', label: 'Expense', needs: 'AddExpenses' }, { to: `/money-out?person=${p.id}`, label: 'Pay', needs: 'AddMoney' }];
  const link = ({ to, label, needs }: Step, look: string, words: ReactNode = t(label)) => can(needs) && <Link to={to} className={`btn min-h-13 ${look}`}>{words}</Link>;
  if (!can(first.needs) && !can(main.needs)) return null;
  const wide = p.type === 'Labourer' || p.type === 'Partner';
  return <BottomBar><div className="flex gap-3">{link(first, wide ? 'btn-outline flex-1' : 'btn-outline', wide ? undefined : `+ ${t(first.label)}`)}{link(main, 'btn-primary flex-1')}</div></BottomBar>;
}
