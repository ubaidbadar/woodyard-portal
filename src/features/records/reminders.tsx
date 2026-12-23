import { useState } from 'react';
import { Link } from 'react-router';
import { Banknote, Bell, Check, Plus, Undo2, Users, Wallet, type LucideIcon } from 'lucide-react';
import { dayMonth, rs, rupees, shiftDay, today, waNumber } from '../../data/format';
import { reminderLabel, typeLabel, UserError, type Reminder, type ReminderKind } from '../../data/model';
import { toReminder } from '../../data/read';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Chips, toast } from '../../ui';
import Modal from '../../ui/modal';
import { DateField, NumberField, TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Notice, Panel, QueryState } from '../shared/parts';
import { PersonField } from '../shared/pick_people';
import { useRecords, useWorkspace } from '../workspace/workspace';

function AddReminderPanel({ personId = '', ...tools }: OverlayProps & { personId?: string }) {
  const { t } = useLanguage();
  const { people, repo } = useWorkspace();
  const [who, setWho] = useState(personId);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(shiftDay(today(), 1));
  const [note, setNote] = useState('');
  const { busy, error, errorOf, save, clear } = useSave();
  return <Modal {...tools} title={t('Add reminder')}>
    <div className="space-y-4" onInput={clear} onClick={(event) => { if (!(event.target as HTMLElement).closest('.btn-primary')) clear(); }}>
      <PersonField label={t('Who')} title={t('Who')} placeholder={t('Choose a person')} people={people} chosen={who ? [who] : []} onChange={([id]) => setWho(id ?? '')} detail={(p) => t(typeLabel[p.type])} error={errorOf('personId')} />
      <div className="grid grid-cols-2 gap-3"><NumberField label={t('Amount')} value={amount} onText={setAmount} /><DateField label={t('Date')} future value={day} onText={setDay} /></div>
      <TextField label={t('Note (optional)')} placeholder={t('Promised on phone')} value={note} onText={setNote} />
      {error && !errorOf('personId') && <Notice tone="bad">{error}</Notice>}
      <button className="btn btn-primary w-full" disabled={busy} aria-busy={busy} onClick={() => save(async () => { if (!day) throw new UserError('Choose the date'); await repo.addReminder(who, rupees(amount), day, note); toast.success(t('Reminder added')); }, tools.close)}>{t('Add reminder')}</button>
    </div>
  </Modal>;
}
export const AddReminder = withOverlay(AddReminderPanel) as (props: { personId?: string; component: OverlayTrigger }) => React.ReactNode;

const icons: Record<ReminderKind, LucideIcon> = { ToTake: Wallet, ToPay: Banknote, Wages: Users };

/** What a reminder is about, its amount, the page that settles it, and a tick when it is done. */
function ReminderRow({ reminder: r }: { reminder: Reminder }) {
  const { t } = useLanguage();
  const { repo, byId, business, can } = useWorkspace();
  const person = byId.get(r.personId ?? '');
  const Icon = icons[r.kind];
  const settle = r.kind === 'ToTake' ? { to: `/money-in?person=${r.personId}`, label: 'Take payment' } : r.kind === 'Wages' ? { to: `/wages/${r.personId}`, label: 'Pay wages' } : { to: `/money-out?person=${r.personId}`, label: 'Pay' };
  const ask = `Assalam o Alaikum ${person?.name ?? ''}, ${rs(r.amount)} payment reminder. ${business.name}`;
  return <div className="row flex-wrap">
    <span className={`icon-tile ${r.done ? 'opacity-60' : ''}`}><Icon aria-hidden="true" /></span>
    <span className="min-w-0 flex-1 basis-32"><span className={`block font-semibold ${r.done ? 'text-muted' : 'text-ink'}`}>{t(r.title)}</span>
      <span className="sub">{person ? <Link className="hover:underline" to={`/${person.type === 'Workshop' ? 'workshops' : 'people'}/${person.id}`}>{r.detail}</Link> : r.detail} · <bdi>{dayMonth(r.day)}</bdi></span></span>
    {r.amount > 0 && <span className={`amount ${r.done ? '' : r.kind === 'ToTake' ? 'good' : 'bad'}`}>{rs(r.amount)}</span>}
    <span className="flex gap-2 max-tab:ms-12.5 max-tab:basis-full">
      {!r.done && person && can('AddMoney') && <Link to={settle.to} className="btn btn-outline text-sm">{t(settle.label)}</Link>}
      {!r.done && r.kind === 'ToTake' && person?.phone && <a className="btn btn-outline text-sm" href={`https://wa.me/${waNumber(person.phone)}?text=${encodeURIComponent(ask)}`} target="_blank" rel="noreferrer">{t('WhatsApp')}</a>}
      <button type="button" className={`btn btn-icon ${r.done ? 'btn-ghost' : 'btn-outline'}`} aria-label={`${t(r.done ? 'Not done' : 'Mark done')}: ${r.title} ${r.detail}`} title={t(r.done ? 'Not done' : 'Mark done')}
        onClick={() => void repo.setReminderDone(r.id, !r.done).catch(() => toast.error(t('Could not save. Try again.')))}>{r.done ? <Undo2 aria-hidden="true" /> : <Check aria-hidden="true" />}</button>
    </span>
  </div>;
}

export default function Reminders() {
  const { t } = useLanguage();
  const [kind, setKind] = useState<ReminderKind | 'All'>('All');
  const query = useRecords('reminders', toReminder, { order: 'day' });
  const used = (['ToTake', 'ToPay', 'Wages'] as const).filter((k) => query.data?.some((r) => r.kind === k));
  const now = today();
  const week = shiftDay(now, 7);
  const list = (query.data ?? []).filter((r) => kind === 'All' || r.kind === kind);
  const open = list.filter((r) => !r.done);
  const groups = ([['Today', open.filter((r) => r.day <= now)], ['This week', open.filter((r) => r.day > now && r.day <= week)], ['Later', open.filter((r) => r.day > week)], ['Done', list.filter((r) => r.done).reverse().slice(0, 20)]] as const).filter(([, items]) => items.length);
  const count = (from: string, to: string) => (query.data ?? []).filter((r) => !r.done && r.day >= from && r.day <= to).length;
  return <AddReminder component={({ open: add }) => <Page title={t('Reminders')} subtitle={query.data && `${count('', now)} ${t('today')} · ${count(shiftDay(now, 1), week)} ${t('this week')}`} menu={[{ label: t('Add reminder'), icon: Plus, onClick: add }]}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      {used.length > 1 && <Chips label={t('Type')} options={[['All', t('All')] as const, ...used.map((k) => [k, t(reminderLabel[k])] as const)]} value={kind} onChange={setKind} />}
      <button type="button" className="btn btn-outline max-tab:w-full" onClick={add}><Plus aria-hidden="true" />{t('Add reminder')}</button>
    </div>
    <QueryState query={query}>{() => (groups.length ? <div className="grid items-start gap-4 *:min-w-0 desk:grid-cols-2">{groups.map(([title, items]) => <Panel key={title} title={t(title)}>{items.map((r) => <ReminderRow key={r.id} reminder={r} />)}</Panel>)}</div>
      : <Panel><Empty icon={Bell} title={t('No reminders')} text={t('Add one for a payment you have to take or give.')} /></Panel>)}</QueryState>
    <p className="text-sm text-muted">{t('Your phone gives the notification at 9 AM on the day.')}</p>
  </Page>} />;
}
