import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, Plus } from 'lucide-react';
import { dayMonth, rs, rupees, shiftDay, today, waNumber } from '../../data/format';
import { reminderLabel, typeLabel, UserError, type Reminder, type ReminderKind } from '../../data/model';
import { toReminder } from '../../data/read';
import type { OverlayProps, OverlayTrigger } from '../../hoc/withOverlay';
import withOverlay from '../../hoc/withOverlay';
import useSave from '../../hooks/useSave';
import { useLanguage } from '../../i18n/language';
import { Checkbox, Chips, Modal, toast } from '../../ui';
import ModalPanel from '../../ui/modal';
import { DateField, NumberField, PhotosField, TextField } from '../shared/fields';
import Page from '../shared/page';
import { Empty, Panel, QueryState, RowText, SaveButton, SaveError } from '../shared/parts';
import Photo from '../shared/photo';
import { PersonField } from '../shared/pick_people';
import { useRecords, useWorkspace } from '../workspace/workspace';
import { saveNow } from '../shared/save_now';

function AddReminderPanel({ personId = '', ...tools }: OverlayProps & { personId?: string }) {
  const { t } = useLanguage();
  const { people, repo } = useWorkspace();
  const [who, setWho] = useState(personId);
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState(shiftDay(today(), 1));
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const saving = useSave();
  const { errorOf, save, clear } = saving;
  return <ModalPanel {...tools} title={t('Add reminder')}>
    <div className="space-y-4" onInput={clear} onClick={(event) => { if (!(event.target as HTMLElement).closest('.btn-primary')) clear(); }}>
      <PersonField label={t('Who')} title={t('Who')} placeholder={t('Choose a person')} people={people} chosen={who ? [who] : []} onChange={([id]) => setWho(id ?? '')} detail={(p) => t(typeLabel[p.type])} error={errorOf('personId')} />
      <div className="grid grid-cols-2 gap-3"><NumberField label={t('Amount')} value={amount} onText={setAmount} /><DateField label={t('Date')} future value={day} onText={setDay} /></div>
      <TextField label={t('Note (optional)')} placeholder={t('Promised on phone')} value={note} onText={setNote} />
      <PhotosField label={t('Photo (optional)')} ids={photos} onChange={setPhotos} />
      <SaveError form={saving} boxes={['personId']} />
      <SaveButton form={saving} className="btn btn-primary w-full" onClick={() => save(async () => { if (!day) throw new UserError('Choose the date'); await repo.addReminder(who, rupees(amount), day, note, photos); toast.success(t('Reminder added')); }, tools.close)}>{t('Add reminder')}</SaveButton>
    </div>
  </ModalPanel>;
}
export const AddReminder = withOverlay(AddReminderPanel) as (props: { personId?: string; component: OverlayTrigger }) => React.ReactNode;

/** A tick when it is done, what it is about and its amount; under it, what settles it. */
function ReminderRow({ reminder: r }: { reminder: Reminder }) {
  const { t } = useLanguage();
  const { repo, byId, business, can, base } = useWorkspace();
  const person = byId.get(r.personId ?? '');
  const settle = r.kind === 'ToTake' ? { to: `/money-in?person=${r.personId}`, label: 'Take payment' } : r.kind === 'Wages' ? { to: `/wages/${r.personId}`, label: 'Pay wages' } : { to: `/money-out?person=${r.personId}`, label: 'Pay' };
  const ask = `Assalam o Alaikum ${person?.name ?? ''}, ${rs(r.amount)} payment reminder. ${business.name}`;
  const words = <RowText title={<bdi className={r.done ? 'text-muted line-through' : ''}>{t(r.title)}</bdi>} detail={<>{r.detail} · <bdi>{dayMonth(r.day)}</bdi></>} />;
  return <div className="row flex-wrap">
    <Checkbox aria-label={`${t('Done')}: ${r.title} ${r.detail}`} checked={r.done} onChange={() => saveNow(repo.setReminderDone(r.id, !r.done))} />
    {person ? <Link className="flex min-w-0 flex-1 hover:underline" to={`/${person.type === 'Workshop' ? 'workshops' : 'people'}/${person.id}`}>{words}</Link> : words}
    {r.photos[0] && <Modal title={t(r.title)} component={({ open }) => <button type="button" className="cursor-pointer" aria-label={t('See photo')} onClick={open}><Photo base={base} id={r.photos[0]!} alt="" className="size-11 rounded-small" /></button>}>
      <div className="space-y-3">{r.photos.map((id) => <Photo key={id} base={base} id={id} alt={r.title} className="max-h-[70dvh] w-full rounded-control object-contain" />)}</div></Modal>}
    {r.amount > 0 && <span className={`amount text-sm ${r.done ? 'text-muted' : r.kind === 'ToTake' ? 'good' : 'bad'}`}>{rs(r.amount)}</span>}
    {!r.done && person && <span className="flex basis-full gap-4 ps-8 text-sm font-bold text-accent *:inline-flex *:min-h-9 *:items-center *:hover:underline">
      {can('AddMoney') && <Link to={settle.to}>{t(settle.label)}</Link>}
      {r.kind === 'ToTake' && person.phone && <a href={`https://wa.me/${waNumber(person.phone)}?text=${encodeURIComponent(ask)}`} target="_blank" rel="noreferrer">{t('WhatsApp')}</a>}
    </span>}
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
  return <AddReminder component={({ open: add }) => <Page title={t('Reminders')} subtitle={query.data && `${count('', now)} ${t('today')} · ${count(shiftDay(now, 1), week)} ${t('this week')}`} actions={<button type="button" className="btn btn-icon head-icon" aria-label={t('Add reminder')} title={t('Add reminder')} onClick={add}><Plus aria-hidden="true" /></button>}>
    {used.length > 1 && <Chips label={t('Type')} options={[['All', t('All')] as const, ...used.map((k) => [k, t(reminderLabel[k])] as const)]} value={kind} onChange={setKind} />}
    <QueryState query={query}>{() => (groups.length ? <>{groups.map(([title, items]) => <section key={title} className="space-y-2"><h2 className="section">{t(title)}</h2><Panel className="py-1.5!">{items.map((r) => <ReminderRow key={r.id} reminder={r} />)}</Panel></section>)}
      <p className="text-center text-[0.8125rem] text-muted">{t('Your phone gives the notification at 9 AM on the day.')}</p></>
      : <Empty icon={Bell} title={t('No reminders')} text={t('Add one for a payment you have to take or give.')} />)}</QueryState>
  </Page>} />;
}
